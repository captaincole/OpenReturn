/*
 * Cade in the desktop app is Cade's own code: the same tools, skills and
 * instructions as the Mastra agents (cade/src/mastra/agents/cade.ts and
 * cadeDeductions.ts), run by the desktop's loop (core/agent.ts) instead of
 * Mastra's. A tool keeps its id as its name, as Mastra names it to the model.
 */
import { z } from "zod";
import { cadeInstructions } from "../../../cade/src/mastra/agents/cade.instructions";
import { cadeDeductionsInstructions } from "../../../cade/src/mastra/agents/cadeDeductions.instructions";
import { ensureAppSchema, setAppDbClient } from "../../../cade/src/mastra/db/appDb";
import { topicSkills } from "../../../cade/src/mastra/skills";
import { listAIDecisions, recordAIDecision } from "../../../cade/src/mastra/tools/core/aiDecisions";
import { recordAssumptions } from "../../../cade/src/mastra/tools/core/assumptions";
import { attachDocument } from "../../../cade/src/mastra/tools/core/attachDocument";
import { getCaseState } from "../../../cade/src/mastra/tools/core/caseState";
import { dismissRequestedAction } from "../../../cade/src/mastra/tools/core/dismissRequestedAction";
import { generateTaxDocuments } from "../../../cade/src/mastra/tools/core/generateTaxDocuments";
import { requestDocumentUploadFor } from "../../../cade/src/mastra/tools/core/requestDocument";
import {
  listOpenQuestionsTool,
  recordTaxFacts,
  resolveOpenQuestion,
} from "../../../cade/src/mastra/tools/core/taxFacts";
import { deductionsTools } from "../../../cade/src/mastra/tools/deductions/deductionsTools";
import { ingestTools } from "../../../cade/src/mastra/tools/ingest/ingestTools";
import { setHostKernel } from "../cadeHost/host";
import { createKernelLibsqlClient } from "../kernel/libsqlClient";
import type { DesktopKernel } from "../kernel/types";
import { RequestContext } from "../shims/mastra/requestContext";
import { keepErrors } from "./appLog";
import { ensureShelfTables } from "./documentShelf";
import { ensureFactDeletionLog } from "./draftStatus";
import { settleInterruptedRuns } from "./interruptedRuns";
import type { ThreadMemoryStore } from "./memory";
import { workingMemorySchema } from "./memory";
import { ToolAndSkillRegistry, type AgentTool } from "./tools";
import { ensureTraceTables } from "./trace";

export type Conversation = "return" | "deductions";

/* Run once at startup: Cade's db modules, blob store and Canon client then reach this kernel. */
export async function connectCade(kernel: DesktopKernel): Promise<void> {
  setHostKernel(kernel);
  await keepErrors(kernel.db);
  setAppDbClient(createKernelLibsqlClient(kernel.db));
  await ensureAppSchema();
  await ensureFactDeletionLog();
  await ensureTraceTables(kernel.db);
  await ensureShelfTables(kernel.db);
  await settleInterruptedRuns();
}

interface MastraLikeTool {
  id: string;
  description: string;
  inputSchema?: z.ZodType;
  execute?: (input: unknown, context?: unknown) => Promise<unknown>;
}

/* The request context Cade's tools read (server/requestContext.ts): who the call is for. */
export function requestContextFor(userId: string) {
  return new RequestContext({ userId, userEmail: null });
}

function fromCadeTool(tool: MastraLikeTool, lazy: boolean): AgentTool {
  return {
    name: tool.id,
    description: tool.description,
    inputSchema: tool.inputSchema ?? z.object({}),
    lazy,
    async execute(input, ctx) {
      if (!tool.execute) throw new Error(`Cade's tool ${tool.id} has no execute()`);
      return tool.execute(input, { requestContext: requestContextFor(ctx.userId) });
    },
  };
}

/* Mastra's working-memory tool, on the desktop's thread store. */
function updateWorkingMemoryTool(memory: ThreadMemoryStore, threadId: string): AgentTool {
  return {
    name: "updateWorkingMemory",
    description:
      "Update the working memory with new information. Pass the whole object: { plan: { id, title, status, note? }[] }.",
    inputSchema: z.object({ memory: z.union([workingMemorySchema, z.string()]) }),
    async execute(input) {
      const raw = (input as { memory: unknown }).memory;
      const parsed = workingMemorySchema.parse(typeof raw === "string" ? JSON.parse(raw) : raw);
      await memory.setWorkingMemory(threadId, parsed);
      return { success: true };
    },
  };
}

/** What reads a document: the skills, and the ingest tools that load when a skill names them. */
export function readingRegistry(): ToolAndSkillRegistry {
  const registry = new ToolAndSkillRegistry();
  for (const tool of Object.values(ingestTools) as unknown as MastraLikeTool[]) {
    registry.registerTool(fromCadeTool(tool, true));
  }
  for (const topic of topicSkills) {
    registry.registerSkill({
      name: topic.skill.name,
      description: topic.skill.description,
      instructions: topic.skill.instructions,
      tools: (Object.values(topic.tools) as unknown as MastraLikeTool[]).map((tool) => tool.id),
    });
  }
  return registry;
}

/* The return conversation: cade/src/mastra/agents/cade.ts. */
function returnRegistry(memory: ThreadMemoryStore, threadId: string): ToolAndSkillRegistry {
  const registry = readingRegistry();
  const coreTools: MastraLikeTool[] = [
    getCaseState,
    recordTaxFacts,
    recordAssumptions,
    recordAIDecision,
    requestDocumentUploadFor("return"),
    attachDocument,
    dismissRequestedAction,
    generateTaxDocuments,
    listOpenQuestionsTool,
    resolveOpenQuestion,
    listAIDecisions,
  ] as unknown as MastraLikeTool[];
  for (const tool of coreTools) registry.registerTool(fromCadeTool(tool, false));
  registry.registerTool(updateWorkingMemoryTool(memory, threadId));
  return registry;
}

/* The deductions conversation: cade/src/mastra/agents/cadeDeductions.ts. */
function deductionsRegistry(): ToolAndSkillRegistry {
  const registry = new ToolAndSkillRegistry();
  for (const tool of Object.values(deductionsTools) as unknown as MastraLikeTool[]) {
    registry.registerTool(fromCadeTool(tool, false));
  }
  return registry;
}

export function cadeAgent(conversation: Conversation, memory: ThreadMemoryStore, threadId: string) {
  return conversation === "deductions"
    ? { instructions: cadeDeductionsInstructions, registry: deductionsRegistry() }
    : { instructions: cadeInstructions, registry: returnRegistry(memory, threadId) };
}

/*
 * Cade's document readers (the `ingest-…` tools), for the document shelf: it
 * reads a file once with a reader's schema, and a return records the reading
 * later with the reader's own code.
 */
export function documentReaders(): AgentTool[] {
  return (Object.values(ingestTools) as unknown as MastraLikeTool[])
    .filter((tool) => tool.id.startsWith("ingest-"))
    .map((tool) => fromCadeTool(tool, false));
}

/** The rules of the skills that name this reader: how Cade reads that document. */
export function readerInstructions(toolName: string): string {
  return topicSkills
    .filter((topic) =>
      (Object.values(topic.tools) as unknown as MastraLikeTool[]).some(
        (tool) => tool.id === toolName,
      ),
    )
    .map((topic) => topic.skill.instructions)
    .join("\n\n");
}
