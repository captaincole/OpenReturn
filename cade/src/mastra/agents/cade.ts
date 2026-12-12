import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { modelFor } from "../models";
import { cadeRequestContextSchema } from "../server/requestContext";
import { topicSkillList } from "../skills";
import { listAIDecisions, recordAIDecision } from "../tools/aiDecisions";
import { recordAssumptions } from "../tools/assumptions";
import { attachDocument } from "../tools/attachDocument";
import { getCaseState } from "../tools/caseState";
import { dismissRequestedAction } from "../tools/dismissRequestedAction";
import { generateTaxDocuments } from "../tools/generateTaxDocuments";
import { INGEST_MAX_OUTPUT_TOKENS, ingestToolLoader } from "../tools/ingestTools";
import { requestDocumentUploadFor } from "../tools/requestDocument";
import { listOpenQuestionsTool, recordTaxFacts, resolveOpenQuestion } from "../tools/taxFacts";
import { cadeInstructions } from "./cade.instructions";
import { cadeWorkingMemorySchema } from "./cade.workingMemory";
import { PdfAttachmentRasterizer } from "./pdfAttachments";

export const cade = new Agent({
  id: "cade",
  name: "Cade",
  instructions: cadeInstructions,
  model: modelFor("cade"),
  /*
   * The user identity userMiddleware sets, validated before the first
   * model call (server/requestContext.ts). Every tool declares the same.
   */
  requestContextSchema: cadeRequestContextSchema,
  /*
   * The rules for each document type and topic. The prompt carries one line
   * for each skill; Cade loads the rules when the document or topic comes up.
   */
  skills: topicSkillList,
  inputProcessors: [new PdfAttachmentRasterizer(), ingestToolLoader()],
  /* A turn is about 5 steps; 20 leaves room for batched scope decisions. */
  defaultOptions: { maxSteps: 20, modelSettings: { maxOutputTokens: INGEST_MAX_OUTPUT_TOKENS } },
  tools: {
    getCaseState,
    recordTaxFacts,
    recordAssumptions,
    recordAIDecision,
    requestDocumentUpload: requestDocumentUploadFor("return"),
    attachDocument,
    dismissRequestedAction,
    generateTaxDocuments,
    listOpenQuestions: listOpenQuestionsTool,
    resolveOpenQuestion,
    listAIDecisions,
  },
  /*
   * No storage of its own: Memory uses the Mastra instance's store
   * (server/storage.ts), so threads and messages live in mastra.db with
   * the rest of the runtime state.
   */
  memory: new Memory({
    options: {
      /* One thread per user and return year, so working memory follows each filing. */
      workingMemory: {
        enabled: true,
        scope: "thread",
        schema: cadeWorkingMemorySchema,
      },
    },
  }),
});
