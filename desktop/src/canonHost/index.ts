/*
 * Connects Cade to Canon: the two calls below run Canon's own workflows
 * (canon/src/workflows), and Cade gets them through canon/client.ts.
 * The bundler swaps the parts that need Node (see cadeBundle.ts).
 */
import { setCanonTools } from "../../../cade/src/canon/client";
import { valuesOfUser } from "../../../cade/src/db/idVault";
import { maskIds } from "../../../cade/src/redact/find";
import { stopIfHeld } from "../../../cade/src/redact/outboundCheck";
import { isReadHere } from "../../../cade/src/redact/setting";
import type { JudgeRun } from "../../../canon/src/judge";
import { setEmbedFetch } from "../../../canon/src/refdocs/embeddings";
import { answerQuestion, type AskStepLog } from "../../../canon/src/workflows/ask";
import { askInputSchema, type AskStage } from "../../../canon/src/workflows/ask/types";
import { groundDecision } from "../../../canon/src/workflows/ground";
import { groundInputSchema, type GroundStepLog } from "../../../canon/src/workflows/ground/schemas";
import { LOCAL_USER_ID } from "../core/filingStore";
import type { ModelConfig } from "../core/llm";
import type { DesktopKernel } from "../kernel/types";
import { judgeRunWith } from "./judgeRun";

type StageListener = (stage: AskStage) => void;
let stageListener: StageListener | null = null;

/** Called at the start of each step of an Ask answer. One listener: the Ask screen. */
export function onAskStage(listener: StageListener | null): void {
  stageListener = listener;
}

/* A run that fails keeps the log of the steps that ran. */
async function withStepLog<S, R extends object>(run: (steps: S[]) => Promise<R>) {
  const steps: S[] = [];
  try {
    return { status: "ok" as const, ...(await run(steps)) };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    return { status: "failed" as const, error, log: { steps } };
  }
}

type RunFor = (signal: AbortSignal) => JudgeRun;

const runAsk = (runFor: RunFor) => (raw: unknown, signal: AbortSignal) => {
  const input = askInputSchema.parse(raw);
  const onStage = (stage: AskStage) => stageListener?.(stage);
  return withStepLog<AskStepLog, object>((steps) =>
    answerQuestion(runFor(signal), { ...input, steps, onStage }),
  );
};

const runGround = (runFor: RunFor) => (raw: unknown, signal: AbortSignal) => {
  const input = groundInputSchema.parse(raw);
  return withStepLog<GroundStepLog, object>((steps) =>
    groundDecision(runFor(signal), input, { steps }),
  );
};

/* Ollama is on this computer, and the page's security policy lets only the kernel call it. */
function embedThroughKernel(kernel: DesktopKernel): void {
  setEmbedFetch(async (url, init) => {
    const request = { provider: "ollama" as const, url, ...init };
    /* Search also takes free text directly from the library and command palette. */
    if (isReadHere()) {
      const batch = JSON.parse(init.body) as { input: string[] };
      const held = await valuesOfUser(LOCAL_USER_ID);
      batch.input = maskIds(batch.input, [], held).texts;
      stopIfHeld(batch.input, held);
      request.body = JSON.stringify(batch);
    }
    const { status, body } = await kernel.llm.jsonRequest(request);
    return new Response(body, { status });
  });
}

/**
 * Connects Canon to the judge model, or disconnects it with null. While it is disconnected,
 * a review is stamped review_unreached and runs later.
 */
export function connectCanon(kernel: DesktopKernel, judgeModel: ModelConfig | null): void {
  embedThroughKernel(kernel);
  if (!judgeModel) return setCanonTools({});
  const runFor: RunFor = (signal) => judgeRunWith(kernel, judgeModel, signal);
  setCanonTools({ run_ask: runAsk(runFor), run_ground: runGround(runFor) });
}
