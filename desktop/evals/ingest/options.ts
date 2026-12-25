/* The options of `npm run eval:ingest`. */
import { modelsToRun, type EvalModel, type Tier } from "../lib/models.ts";
import { valueOf } from "../lib/start.ts";

export interface IngestOptions {
  tier: Tier;
  models: EvalModel[];
  /** Runs only documents whose name has this in it. */
  docFilter?: string;
  outDir: string;
}

/** eval:ingest -- [model…] [--full] [--runs=N] [--doc=<part of a name>] [--out=<folder>] */
export function optionsFromArgs(args: string[], defaultOut: string): IngestOptions {
  const tier: Tier = args.includes("--full") ? "full" : "lite";
  return {
    tier,
    models: modelsToRun({
      tier,
      ids: args.filter((arg) => !arg.startsWith("--")),
      runs: Number(valueOf(args, "runs")) || undefined,
      ollamaUrl: process.env.EVAL_PC_OLLAMA_URL || undefined,
    }),
    docFilter: valueOf(args, "doc"),
    outDir: valueOf(args, "out") ?? defaultOut,
  };
}
