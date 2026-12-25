/* The options of a run, from run.ts to the test process: WebdriverIO has no place for them. */
import { modelsToRun, type EvalModel, type Tier } from "../lib/models.ts";

export interface IngestOptions {
  tier: Tier;
  models: EvalModel[];
  /** Runs only documents whose name has this in it. */
  docFilter?: string;
  outDir: string;
}

const VARIABLE = "OPENRETURN_EVAL_OPTIONS";

const valueOf = (args: string[], name: string) =>
  args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);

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

export const optionsToEnv = (options: IngestOptions) => ({ [VARIABLE]: JSON.stringify(options) });

export function optionsFromEnv(): IngestOptions {
  const text = process.env[VARIABLE];
  if (!text) throw new Error("Start this eval with `npm run eval:ingest`.");
  return JSON.parse(text) as IngestOptions;
}
