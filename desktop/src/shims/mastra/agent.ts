/*
 * Stands in for @mastra/core/agent. Canon's judges use an Agent only as a prompt and one
 * model call with an output schema (canon/src/mastra/judge.ts). The call goes to the model
 * the person chose in Settings, so the agent's own `model` is never read.
 */
import type { z } from "zod";

export interface JudgeRequest {
  name: string;
  system: string;
  prompt: string;
  schema: z.ZodType;
  signal?: AbortSignal;
}

type JudgeCall = (request: JudgeRequest) => Promise<unknown>;

let judgeCall: JudgeCall | null = null;

/* canonHost/index.ts sets this each time the judge model changes. */
export function setJudgeCall(next: JudgeCall | null): void {
  judgeCall = next;
}

interface AgentConfig {
  id: string;
  name: string;
  instructions: string;
  [key: string]: unknown;
}

export class Agent {
  readonly id: string;
  readonly name: string;

  constructor(private readonly config: AgentConfig) {
    this.id = config.id;
    this.name = config.name;
  }

  async generate(
    prompt: string,
    options: { structuredOutput: { schema: z.ZodType }; abortSignal?: AbortSignal },
  ): Promise<{ object: unknown }> {
    if (!judgeCall) throw new Error(`${this.name}: no judge model is connected`);
    const object = await judgeCall({
      name: this.name,
      system: this.config.instructions,
      prompt,
      schema: options.structuredOutput.schema,
      signal: options.abortSignal,
    });
    return { object };
  }
}
