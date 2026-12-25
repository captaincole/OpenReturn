/* The options of `npm run eval:prior-year`. */
import { modelsToRun, type EvalModel } from "../lib/models.ts";
import { valueOf } from "../lib/start.ts";
import type { PriorYearEvalTier } from "./cases.ts";

export interface PriorYearOptions {
  models: EvalModel[];
  tier: PriorYearEvalTier | "all";
  /** Runs only the returns whose id has this in it. */
  caseFilter?: string;
  outDir: string;
}

export function optionsFromArgs(args: string[], defaultOut: string): PriorYearOptions {
  const tier = valueOf(args, "tier");
  return {
    models: modelsToRun({
      tier: "lite",
      ids: args.filter((arg) => !arg.startsWith("--")),
      ollamaUrl: process.env.EVAL_PC_OLLAMA_URL || undefined,
    }),
    tier: tier === "smoke" || tier === "politician" ? tier : "all",
    caseFilter: valueOf(args, "case"),
    outDir: valueOf(args, "out") ?? defaultOut,
  };
}
