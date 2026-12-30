/*
 * One Ask The Tax Code question, on Cade's own turn and tables (cade/src/workflows/askTurn).
 * A turn that breaks is marked as failed, so a question never stays open.
 */
import type { Jurisdiction } from "../../../cade/src/canon/jurisdictions";
import {
  addAskTurn,
  createAskThread,
  getAskThread,
  type AskThread,
} from "../../../cade/src/db/askThreads";
import { runAskTurn } from "../../../cade/src/workflows/askTurn";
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

interface Question {
  threadId: string;
  turnId: string;
  /** The question begins its conversation; else it is a follow-up. */
  first: boolean;
  question: string;
  jurisdictions: Jurisdiction[];
}

async function openTurn(asked: Question): Promise<void> {
  const { threadId, turnId, first, question, jurisdictions } = asked;
  if (first) {
    await createAskThread(LOCAL_USER_ID, question, jurisdictions, { threadId, turnId });
    return;
  }
  const added = await addAskTurn(LOCAL_USER_ID, threadId, question, jurisdictions, turnId);
  if ("error" in added) throw new Error("This conversation is still answering a question.");
}

/** Asks one question, and returns its conversation. */
export async function askQuestion(
  args: Question & { onStage: (words: string) => void },
): Promise<AskThread> {
  const { threadId, turnId } = args;
  await openTurn(args);
  onAskStage((stage) => args.onStage(STAGE_WORDS[stage]));
  try {
    await runAskTurn({ userId: LOCAL_USER_ID, threadId, turnId });
  } finally {
    onAskStage(null);
  }
  const thread = await readAskThread(threadId);
  if (!thread) throw new Error("The question was not saved.");
  return thread;
}
