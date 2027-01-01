/* The options of `npm run eval:ingest` and `npm run eval:prior-year`. */
import { modelsToRun, type EvalModel } from "../lib/models.ts";
import type { EvalScope } from "../types.ts";

export interface CliOptions {
  evalId: string;
  scope: EvalScope;
  models: EvalModel[];
  /** Only documents whose name has this in it. */
  filter?: string;
  /** Puts the result in the ones that the project commits. */
  publish: boolean;
  outDir: string;
}

const valueOf = (args: string[], name: string) =>
  args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);

/** <eval> [model…] [--full] [--only=<part of a name>] [--runs=N] [--out=<folder>] [--publish] */
export function optionsFromArgs(
  [evalId, ...args]: string[],
  outDirOf: (evalId: string) => string,
): CliOptions {
  const scope: EvalScope = args.includes("--full") ? "full" : "short";
  return {
    evalId,
    scope,
    models: modelsToRun({
      full: scope === "full",
      ids: args.filter((arg) => !arg.startsWith("--")),
      runs: Number(valueOf(args, "runs")) || undefined,
      ollamaUrl: process.env.EVAL_PC_OLLAMA_URL || undefined,
    }),
    filter: valueOf(args, "only"),
    publish: args.includes("--publish"),
    outDir: valueOf(args, "out") ?? outDirOf(evalId),
  };
}

/* WebdriverIO has no place for options of ours, so they go to the test process like this. */
export const OPTIONS_VARIABLE = "OPENRETURN_EVAL_OPTIONS";
