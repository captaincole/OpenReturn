import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";
import { askCanon } from "../../canon/client";
import {
  ALL_JURISDICTIONS,
  jurisdictionSchema,
  type Jurisdiction,
} from "../../canon/jurisdictions";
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

/* load → answer. A throw ends the run; onError marks the turn failed so the page never waits. */

export const askTurnInputSchema = z.object({
  userId: z.string(),
  threadId: z.string(),
  turnId: z.string(),
});
export type AskTurnInput = z.infer<typeof askTurnInputSchema>;

const historyTurnSchema = z.object({ question: z.string(), answer: z.string() });

const loadedTurnSchema = askTurnInputSchema.extend({
  question: z.string(),
  history: z.array(historyTurnSchema),
  /** The jurisdictions the turn asks Canon to search (stored with the turn by the route). */
  jurisdictions: z.array(jurisdictionSchema).min(1),
  /** Epoch ms when the run started: the turn's duration counts from here. */
  started: z.number(),
});

const askTurnOutputSchema = z.object({
  turnId: z.string(),
  status: z.enum(["completed", "failed"]),
});
export type AskTurnOutput = z.infer<typeof askTurnOutputSchema>;

function history(earlier: AskTurn[]): AskHistoryTurn[] {
  return earlier
    .filter((turn) => turn.status === "completed" && turn.answer)
    .map((turn) => ({ question: turn.question, answer: turn.answer ?? "" }));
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

const loadStep = createStep({
  id: "load",
  inputSchema: askTurnInputSchema,
  outputSchema: loadedTurnSchema,
  execute: async ({ inputData }) => {
    const thread = await getAskThread(inputData.userId, inputData.threadId);
    const turn = thread?.turns.find((candidate) => candidate.id === inputData.turnId);
    if (!thread || !turn) throw new Error(`ask turn ${inputData.turnId} not found`);
    const earlier = thread.turns.filter((prior) => prior.index < turn.index);
    await setAskTurnStage(turn.id, "retrieving");
    return {
      ...inputData,
      question: turn.question,
      history: history(earlier),
      jurisdictions: turn.jurisdictions,
      started: Date.now(),
    };
  },
});

const answerStep = createStep({
  id: "answer",
  inputSchema: loadedTurnSchema,
  outputSchema: askTurnOutputSchema,
  execute: async ({ inputData: turn }) => {
    const changed = stopOnLocalReading();
    const asked = await askedOf(turn.userId, turn.question, turn.history);
    const result = await ask(asked, turn.jurisdictions, changed);
    const durationMs = Date.now() - turn.started;
    if (result.status === "failed") {
      await failAskTurn(turn.turnId, `The answer failed: ${result.error}`, result.log, durationMs);
      return { turnId: turn.turnId, status: "failed" as const };
    }
    await completeAskTurn(turn.turnId, {
      answer: result.answer,
      coverage: result.coverage,
      citations: result.citations,
      missingDocuments: result.missingDocuments,
      /*
       * The query log holds the statute round and the jurisdictions searched too: no new column.
       * A fake Canon may leave the statute fields out. A Canon from before the list sends no
       * jurisdictions: it ignored the list and searched all of them.
       */
      log: {
        steps: result.log.steps,
        statuteConsulted: result.statuteConsulted ?? false,
        conflicts: result.conflicts ?? [],
        jurisdictions: result.jurisdictions ?? ALL_JURISDICTIONS,
      },
      durationMs,
    });
    return { turnId: turn.turnId, status: "completed" as const };
  },
});

export const askTurnWorkflow = createWorkflow({
  id: "ask-turn",
  description: "One Ask The Tax Code turn: load the thread, ask Canon, record the answer.",
  inputSchema: askTurnInputSchema,
  outputSchema: askTurnOutputSchema,
  options: {
    onError: async ({ error, steps, getInitData }) => {
      const { turnId } = askTurnInputSchema.parse(getInitData());
      const loaded =
        steps.load?.status === "success" ? loadedTurnSchema.parse(steps.load.output) : null;
      const reason = error?.message ?? "unknown error";
      const durationMs = loaded ? Date.now() - loaded.started : 0;
      await failAskTurn(turnId, `The answer failed: ${reason}`, { steps: [] }, durationMs);
    },
  },
})
  .then(loadStep)
  .then(answerStep)
  .commit();
