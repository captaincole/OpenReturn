/*
 * Cade in the desktop app is Cade's own code: his tools, skills and instructions (cade/src),
 * run by the desktop's loop (core/agent.ts). A tool's id is its name for the model.
 */
import { z } from "zod";
import { cadeInstructions } from "../../../cade/src/agents/cade.instructions";
import { cadeDeductionsInstructions } from "../../../cade/src/agents/cadeDeductions.instructions";
import { ensureAppSchema, setAppDbClient } from "../../../cade/src/db/appDb";
import { topicSkills } from "../../../cade/src/skills";
import type { CadeRequestContext, CadeTool } from "../../../cade/src/tool";
import { listAIDecisions, recordAIDecision } from "../../../cade/src/tools/core/aiDecisions";
import { recordAssumptions } from "../../../cade/src/tools/core/assumptions";
import { attachDocument } from "../../../cade/src/tools/core/attachDocument";
import { getCaseState } from "../../../cade/src/tools/core/caseState";
import { dismissRequestedAction } from "../../../cade/src/tools/core/dismissRequestedAction";
import { generateTaxDocuments } from "../../../cade/src/tools/core/generateTaxDocuments";
import { requestDocumentUploadFor } from "../../../cade/src/tools/core/requestDocument";
import {
  listOpenQuestionsTool,
  recordTaxFacts,
  resolveOpenQuestion,
} from "../../../cade/src/tools/core/taxFacts";
import { deductionsTools } from "../../../cade/src/tools/deductions/deductionsTools";
import { ingestTools } from "../../../cade/src/tools/ingest/ingestTools";
import { setHostKernel } from "../cadeHost/host";
import { createKernelLibsqlClient } from "../kernel/libsqlClient";
import type { DesktopKernel } from "../kernel/types";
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

/** For whom Cade's tools run. */
export const requestContextFor = (userId: string): CadeRequestContext => ({
  userId,
  userEmail: null,
});

/* Tools with different inputs in one list: the turn loop checks the input before each call. */
type AnyTool = CadeTool<z.ZodType, unknown>;
const toolsOf = (tools: object) => Object.values(tools) as AnyTool[];

function fromCadeTool(tool: AnyTool, lazy: boolean): AgentTool {
  return {
    name: tool.id,
    description: tool.description,
    inputSchema: tool.inputSchema,
    lazy,
    execute: (input, ctx) => tool.execute(input, { requestContext: requestContextFor(ctx.userId) }),
  };
}

/* Cade writes his plan for the conversation with it. */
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
  for (const tool of toolsOf(ingestTools)) {
    registry.registerTool(fromCadeTool(tool, true));
  }
  for (const topic of topicSkills) {
    registry.registerSkill({
      name: topic.skill.name,
      description: topic.skill.description,
      instructions: topic.skill.instructions,
      tools: toolsOf(topic.tools).map((tool) => tool.id),
    });
  }
  return registry;
}

/* The return conversation. */
function returnRegistry(memory: ThreadMemoryStore, threadId: string): ToolAndSkillRegistry {
  const registry = readingRegistry();
  const coreTools = toolsOf([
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
  ]);
  for (const tool of coreTools) registry.registerTool(fromCadeTool(tool, false));
  registry.registerTool(updateWorkingMemoryTool(memory, threadId));
  return registry;
}

/* The deductions conversation. */
function deductionsRegistry(): ToolAndSkillRegistry {
  const registry = new ToolAndSkillRegistry();
  for (const tool of toolsOf(deductionsTools)) {
    registry.registerTool(fromCadeTool(tool, false));
  }
  return registry;
}

/** Tools that the app gives Cade next to his own, and how he uses them. */
export interface MoreForCade {
  instructions: string;
  tools: AgentTool[];
}

export function cadeAgent(
  conversation: Conversation,
  memory: ThreadMemoryStore,
  threadId: string,
  more?: MoreForCade,
) {
  const { instructions, registry } =
    conversation === "deductions"
      ? { instructions: cadeDeductionsInstructions, registry: deductionsRegistry() }
      : { instructions: cadeInstructions, registry: returnRegistry(memory, threadId) };
  for (const tool of more?.tools ?? []) registry.registerTool(tool);
  return {
    instructions: [instructions, more?.instructions].filter(Boolean).join("\n\n"),
    registry,
  };
}

/*
 * Cade's document readers (the `ingest-…` tools), for the document shelf: it
 * reads a file once with a reader's schema, and a return records the reading
 * later with the reader's own code.
 */
export function documentReaders(): AgentTool[] {
  return toolsOf(ingestTools)
    .filter((tool) => tool.id.startsWith("ingest-"))
    .map((tool) => fromCadeTool(tool, false));
}

/** The rules of the skills that name this reader: how Cade reads that document. */
export function readerInstructions(toolName: string): string {
  return topicSkills
    .filter((topic) => toolsOf(topic.tools).some((tool) => tool.id === toolName))
    .map((topic) => topic.skill.instructions)
    .join("\n\n");
}
