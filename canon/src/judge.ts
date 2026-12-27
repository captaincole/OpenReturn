/*
 * A judge is a prompt, and one call of the model with a schema for the answer. No tools and no
 * second structuring pass: on a local model that pass cost more than the judging and could run
 * away. Canon knows no model: the app gives each run the way to call one.
 */
import type { z } from "zod";

export interface Judge {
  id: string;
  /** The name that a log shows. */
  name: string;
  instructions: string;
}

export interface JudgeRequest {
  judge: Judge;
  prompt: string;
  schema: z.ZodType;
}

/** What one run of Canon gets from the app. */
export interface JudgeRun {
  /** Sends one request to the judge model and gives its answer. */
  call(request: JudgeRequest): Promise<unknown>;
  /** Keeps a warning about a step that failed without ending the run. */
  warn(message: string, detail: { err: string }): void;
}

export async function askJudge<S extends z.ZodType>(
  run: JudgeRun,
  judge: Judge,
  prompt: string,
  schema: S,
): Promise<z.infer<S>> {
  const answer = await run.call({ judge, prompt, schema });
  if (!answer) throw new Error(`${judge.name}: no structured output`);
  return schema.parse(answer);
}
