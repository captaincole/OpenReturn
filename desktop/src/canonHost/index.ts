/*
 * Canon in the desktop app is Canon's own code (canon/src/mastra/workflows): the same
 * prompts, search, statute round and citation checks as Canon's own server. A Cade that runs as a
 * server calls it over MCP; here cadeHost/canonClient.ts calls the two tools below. The
 * bundler swaps the parts that need a server (see cadeBundle.ts).
 */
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
import { setCanonTools } from "../cadeHost/canonClient";
import type { ModelConfig } from "../core/llm";
import type { DesktopKernel } from "../kernel/types";
import { setJudgeCall } from "../shims/mastra/agent";
import { judgeCallWith } from "./judgeCall";

const judges = { askQueryFormulator, askAnswerer, queryFormulator, assessRiskAgent, ruleAgent };

/* What Canon's workflows ask of Mastra: a judge by its name, and a logger. */
const mastra = {
  getAgent: (name: keyof typeof judges) => judges[name],
  getLogger: () => console,
} as unknown as Parameters<typeof groundDecision>[0];

type StageListener = (stage: AskStage) => void;
let stageListener: StageListener | null = null;

/** Called at the start of each step of an Ask answer. One listener: the Ask screen. */
export function onAskStage(listener: StageListener | null): void {
  stageListener = listener;
}

/* As Canon's own workflow steps do, a run that fails keeps the log of the steps that ran. */
async function withStepLog<S, R extends object>(run: (steps: S[]) => Promise<R>) {
  const steps: S[] = [];
  try {
    return { status: "ok" as const, ...(await run(steps)) };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    return { status: "failed" as const, error, log: { steps } };
  }
}

const runAsk = (raw: unknown) => {
  const input = askInputSchema.parse(raw);
  const onStage = (stage: AskStage) => stageListener?.(stage);
  return withStepLog<AskStepLog, object>((steps) =>
    answerQuestion(mastra, { ...input, steps, onStage }),
  );
};

const runGround = (raw: unknown) => {
  const input = groundInputSchema.parse(raw);
  return withStepLog<GroundStepLog, object>((steps) => groundDecision(mastra, input, { steps }));
};

/* Ollama is on this computer, and the page's security policy lets only the kernel call it. */
function embedThroughKernel(kernel: DesktopKernel): void {
  setEmbedFetch(async (url, init) => {
    const request = { provider: "ollama" as const, url, ...init };
    const { status, body } = await kernel.llm.jsonRequest(request);
    return new Response(body, { status });
  });
}

/**
 * Connects Canon to the judge model, or disconnects it with null. While it is disconnected,
 * a review is stamped review_unreached and runs later, as when Canon is down on the web.
 */
export function connectCanon(kernel: DesktopKernel, judgeModel: ModelConfig | null): void {
  embedThroughKernel(kernel);
  setJudgeCall(judgeModel ? judgeCallWith(kernel.llm, judgeModel) : null);
  setCanonTools(judgeModel ? { run_ask: runAsk, run_ground: runGround } : {});
}
