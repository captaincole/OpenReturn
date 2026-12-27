/* The judges of a test: each answers from the prompt, by the judge's id. No model is called. */
import type { JudgeRun } from "../../src/judge";

export type JudgeReply = (prompt: string) => Promise<unknown>;

export const fakeJudges = (replies: Record<string, JudgeReply>): JudgeRun => ({
  call: ({ judge, prompt }) => replies[judge.id](prompt),
  warn: () => undefined,
});
