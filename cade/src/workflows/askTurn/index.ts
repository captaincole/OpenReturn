import { askCanon, errorMessage } from "../../canon/client";
import { ALL_JURISDICTIONS, type Jurisdiction } from "../../canon/jurisdictions";
import type { AskHistoryTurn } from "../../canon/schemas";
import {
  completeAskTurn,
  failAskTurn,
  getAskThread,
  setAskTurnStage,
  type AskTurn,
} from "../../db/askThreads";
import { mapStrings, valuesOfUser } from "../../db/idVault";
import { maskIds } from "../../redact/find";
import { stopIfHeld } from "../../redact/outboundCheck";
import { isReadHere, stopOnLocalReading } from "../../redact/setting";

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

/*
 * With local reading on, Canon's hosted judge gets the question and history with each
 * private value as a token ([SSN-1]): what the text itself gives away, and what any of
 * the person's filings holds. An Ask thread has no filing, so the tokens are
 * numbered for this call alone and mean nothing anywhere else: `restore` puts the
 * values back before anything Canon said is stored or shown. The stored turn then
 * reads as the taxpayer wrote it, and the next call masks it again.
 */
async function askedOf(userId: string, question: string, earlier: AskHistoryTurn[]) {
  if (!isReadHere()) return { input: { question, history: earlier } };
  const texts = earlier.flatMap((each) => [each.question, each.answer]);
  texts.push(question);
  /* A bare follow-up can answer a bank question in the preceding reply. */
  const contexts = texts.map((_, index) => (index % 2 ? "" : (texts[index - 1] ?? "")));
  const onFile = await valuesOfUser(userId);
  const { texts: masked, restore } = maskIds(texts, contexts, onFile);
  stopIfHeld(masked, onFile);
  const history = earlier.map((_, index) => ({
    question: masked[index * 2],
    answer: masked[index * 2 + 1],
  }));
  return { input: { question: masked[masked.length - 1], history }, restore };
}

/* Canon's reply with the call's tokens put back. A failure's text can quote the question too. */
async function ask(
  asked: Awaited<ReturnType<typeof askedOf>>,
  jurisdictions: Jurisdiction[],
  changed?: AbortSignal,
) {
  const { input, restore } = asked;
  changed?.throwIfAborted();
  if (!restore) return askCanon({ ...input, jurisdictions }, changed);
  try {
    const reply = await askCanon({ ...input, jurisdictions });
    return (await mapStrings(reply, restore)) as typeof reply;
  } catch (error) {
    if (error instanceof Error) error.message = restore(error.message);
    throw error;
  }
}

async function answerTurn(input: AskTurnInput, started: number): Promise<AskTurnStatus> {
  const { turnId, userId } = input;
  const { question, history, jurisdictions } = await loadTurn(input);
  const changed = stopOnLocalReading();
  const asked = await askedOf(userId, question, history);
  const result = await ask(asked, jurisdictions, changed);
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
