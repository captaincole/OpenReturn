import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { modelFor } from "../models";
import { withIdTokensAll } from "../redact/withIdTokens";
import { cadeRequestContextSchema } from "../server/requestContext";
import { topicSkillList } from "../skills";
import { listAIDecisions, recordAIDecision } from "../tools/core/aiDecisions";
import { recordAssumptions } from "../tools/core/assumptions";
import { attachDocument } from "../tools/core/attachDocument";
import { getCaseState } from "../tools/core/caseState";
import { dismissRequestedAction } from "../tools/core/dismissRequestedAction";
import { generateTaxDocuments } from "../tools/core/generateTaxDocuments";
import { requestDocumentUploadFor } from "../tools/core/requestDocument";
import { listOpenQuestionsTool, recordTaxFacts, resolveOpenQuestion } from "../tools/core/taxFacts";
import { INGEST_MAX_OUTPUT_TOKENS, ingestToolLoader } from "../tools/ingest/ingestTools";
import { cadeInstructions } from "./cade.instructions";
import { cadeWorkingMemorySchema } from "./cade.workingMemory";
import { IdRedactor } from "./idRedactor";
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
  /* The ID redactor first: with REDACT_IDS on it withholds a file before the rasterizer renders it. */
  inputProcessors: [new IdRedactor(), new PdfAttachmentRasterizer(), ingestToolLoader()],
  /* A turn is about 5 steps; 20 leaves room for batched scope decisions. */
  defaultOptions: { maxSteps: 20, modelSettings: { maxOutputTokens: INGEST_MAX_OUTPUT_TOKENS } },
  /* Each behind the ID-token boundary (redact/withIdTokens.ts). */
  tools: withIdTokensAll({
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
  }),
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
