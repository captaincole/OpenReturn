import { askCanon, errorMessage } from "../../canon/client";
import { ALL_JURISDICTIONS } from "../../canon/jurisdictions";
import type { AskHistoryTurn } from "../../canon/schemas";
import {
  completeAskTurn,
  failAskTurn,
  getAskThread,
  setAskTurnStage,
  type AskTurn,
} from "../../db/askThreads";

export interface AskTurnInput {
  userId: string;
  threadId: string;
  turnId: string;
}

type AskTurnStatus = "completed" | "failed";

function history(earlier: AskTurn[]): AskHistoryTurn[] {
  return earlier
    .filter((turn) => turn.status === "completed" && turn.answer)
    .map((turn) => ({ question: turn.question, answer: turn.answer ?? "" }));
}

async function loadTurn({ userId, threadId, turnId }: AskTurnInput) {
  const thread = await getAskThread(userId, threadId);
  const turn = thread?.turns.find((candidate) => candidate.id === turnId);
  if (!thread || !turn) throw new Error(`ask turn ${turnId} not found`);
  await setAskTurnStage(turn.id, "retrieving");
  return {
    question: turn.question,
    history: history(thread.turns.filter((prior) => prior.index < turn.index)),
    /* The jurisdictions the turn asks Canon to search, stored with the turn. */
    jurisdictions: turn.jurisdictions,
  };
}

async function answerTurn(input: AskTurnInput, started: number): Promise<AskTurnStatus> {
  const { turnId } = input;
  const result = await askCanon(await loadTurn(input));
  const durationMs = Date.now() - started;
  if (result.status === "failed") {
    await failAskTurn(turnId, `The answer failed: ${result.error}`, result.log, durationMs);
    return "failed";
  }
  await completeAskTurn(turnId, {
    answer: result.answer,
    coverage: result.coverage,
    citations: result.citations,
    missingDocuments: result.missingDocuments,
    /*
     * The query log holds the statute round and the jurisdictions searched too: no new column.
     * A fake Canon may leave these fields out.
     */
    log: {
      steps: result.log.steps,
      statuteConsulted: result.statuteConsulted ?? false,
      conflicts: result.conflicts ?? [],
      jurisdictions: result.jurisdictions ?? ALL_JURISDICTIONS,
    },
    durationMs,
  });
  return "completed";
}

/**
 * One Ask The Tax Code turn: loads the thread, asks Canon and records the answer. A turn that
 * breaks is marked failed, so the page never waits for it.
 */
export async function runAskTurn(input: AskTurnInput): Promise<AskTurnStatus> {
  const started = Date.now();
  try {
    return await answerTurn(input, started);
  } catch (err) {
    const reason = `The answer failed: ${errorMessage(err)}`;
    await failAskTurn(input.turnId, reason, { steps: [] }, Date.now() - started);
    return "failed";
  }
}
