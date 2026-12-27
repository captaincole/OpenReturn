/*
 * Connects Cade to Canon: the two calls below run Canon's own workflows
 * (canon/src/mastra/workflows), and Cade gets them through canon/client.ts.
 * The bundler swaps the parts that need Node (see cadeBundle.ts).
 */
import { setCanonTools } from "../../../cade/src/mastra/canon/client";
import { valuesOfUser } from "../../../cade/src/mastra/db/idVault";
import { maskIds } from "../../../cade/src/mastra/redact/find";
import { stopIfHeld } from "../../../cade/src/mastra/redact/outboundCheck";
import { isReadHere } from "../../../cade/src/mastra/redact/setting";
import { answerQuestion, type AskStepLog } from "../../../canon/src/mastra/workflows/ask";
import { askAnswerer } from "../../../canon/src/mastra/workflows/ask/judges/askAnswerer";
import { askQueryFormulator } from "../../../canon/src/mastra/workflows/ask/judges/askQueryFormulator";
import { askInputSchema, type AskStage } from "../../../canon/src/mastra/workflows/ask/types";
import { groundDecision } from "../../../canon/src/mastra/workflows/ground";
import { assessRiskAgent } from "../../../canon/src/mastra/workflows/ground/judges/assessRiskAgent";
import { queryFormulator } from "../../../canon/src/mastra/workflows/ground/judges/queryFormulator";
import { ruleAgent } from "../../../canon/src/mastra/workflows/ground/judges/ruleAgent";
import {
  groundInputSchema,
  type GroundStepLog,
} from "../../../canon/src/mastra/workflows/ground/schemas";
import { setEmbedFetch } from "../../../canon/src/refdocs/embeddings";
import { LOCAL_USER_ID } from "../core/filingStore";
import type { ModelConfig } from "../core/llm";
import type { DesktopKernel } from "../kernel/types";
import { setJudgeCall, type Agent } from "../shims/mastra/agent";
import { judgeCallWith } from "./judgeCall";

const judges = { askQueryFormulator, askAnswerer, queryFormulator, assessRiskAgent, ruleAgent };

/*
 * What Canon's workflows ask of Mastra: a judge by its name, and a logger. Each judge of a run
 * stops with the run's signal.
 */
function mastraFor(signal: AbortSignal) {
  const getAgent = (name: keyof typeof judges) => {
    const agent = judges[name] as unknown as Agent;
    const generate: Agent["generate"] = (prompt, options) =>
      agent.generate(prompt, { ...options, abortSignal: signal });
    return { name: agent.name, generate };
  };
  return { getAgent, getLogger: () => console } as unknown as Parameters<typeof groundDecision>[0];
}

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

const runAsk = (raw: unknown, signal: AbortSignal) => {
  const input = askInputSchema.parse(raw);
  const onStage = (stage: AskStage) => stageListener?.(stage);
  return withStepLog<AskStepLog, object>((steps) =>
    answerQuestion(mastraFor(signal), { ...input, steps, onStage }),
  );
};

const runGround = (raw: unknown, signal: AbortSignal) => {
  const input = groundInputSchema.parse(raw);
  return withStepLog<GroundStepLog, object>((steps) =>
    groundDecision(mastraFor(signal), input, { steps }),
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
  setJudgeCall(judgeModel ? judgeCallWith(kernel, judgeModel) : null);
  setCanonTools(judgeModel ? { run_ask: runAsk, run_ground: runGround } : {});
}
