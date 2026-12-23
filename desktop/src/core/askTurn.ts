/*
 * One Ask The Tax Code question, on Cade's own ask-turn workflow and tables, as the web
 * app's Ask routes run it (cade/src/mastra/server/routes/ask.ts). The workflow marks a turn
 * that breaks as failed, so a question never stays open.
 */
import type { Jurisdiction } from "../../../cade/src/mastra/canon/jurisdictions";
import {
  addAskTurn,
  createAskThread,
  getAskThread,
  type AskThread,
} from "../../../cade/src/mastra/db/askThreads";
import { askTurnWorkflow } from "../../../cade/src/mastra/workflows/askTurn";
import { onAskStage } from "../canonHost";
import { LOCAL_USER_ID } from "./filingStore";

export type { AskThread };
export type AskTurn = AskThread["turns"][number];

export const readAskThread = (threadId: string): Promise<AskThread | null> =>
  getAskThread(LOCAL_USER_ID, threadId);

const STAGE_WORDS = {
  formulating: "Writing search queries",
  retrieving: "Searching the library",
  answering: "Reading the passages and writing the answer",
} as const;

async function openTurn(
  threadId: string | null,
  question: string,
  jurisdictions: Jurisdiction[],
): Promise<{ threadId: string; turnId: string }> {
  if (threadId === null) return createAskThread(LOCAL_USER_ID, question, jurisdictions);
  const added = await addAskTurn(LOCAL_USER_ID, threadId, question, jurisdictions);
  if ("error" in added) throw new Error("This conversation is still answering a question.");
  return { threadId, turnId: added.turnId };
}

/** Asks one question, in a new conversation or as a follow-up, and returns the conversation. */
export async function askQuestion(args: {
  threadId: string | null;
  question: string;
  jurisdictions: Jurisdiction[];
  onStage: (words: string) => void;
}): Promise<AskThread> {
  const { threadId, turnId } = await openTurn(args.threadId, args.question, args.jurisdictions);
  onAskStage((stage) => args.onStage(STAGE_WORDS[stage]));
  try {
    const run = await askTurnWorkflow.createRun({ resourceId: LOCAL_USER_ID });
    await run.start({ inputData: { userId: LOCAL_USER_ID, threadId, turnId } });
  } finally {
    onAskStage(null);
  }
  const thread = await readAskThread(threadId);
  if (!thread) throw new Error("The question was not saved.");
  return thread;
}
