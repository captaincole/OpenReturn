/*
 * Stands in for @mastra/core/workflows so Cade's and Canon's workflows run in
 * the desktop's WebView unchanged. It covers what they use: createStep,
 * createWorkflow(...).then(step)...commit(), createRun, start, startAsync and
 * options.onError. Steps run in order; each step's output is the next one's input.
 */
import type { z } from "zod";

interface StepContext<TIn> {
  inputData: TIn;
  getInitData: () => unknown;
  getStepResult: (step: { id: string } | string) => unknown;
  requestContext?: unknown;
  mastra?: unknown;
  [key: string]: unknown;
}

export interface Step<TIn = unknown, TOut = unknown> {
  id: string;
  description?: string;
  inputSchema?: z.ZodType;
  outputSchema?: z.ZodType;
  execute: (context: StepContext<TIn>) => Promise<TOut>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createStep<T extends Step<any, any>>(step: T): T {
  return step;
}

type StepRecord = Record<string, { status: string; output?: unknown; error?: unknown }>;

export type WorkflowResult<TOut> =
  | { status: "success"; result: TOut; steps: StepRecord }
  | { status: "failed"; error: unknown; steps: StepRecord };

interface WorkflowOptions {
  onError?: (args: {
    error: unknown;
    steps: StepRecord;
    getInitData: () => unknown;
  }) => Promise<void> | void;
}

interface WorkflowConfig {
  id: string;
  inputSchema?: z.ZodType;
  outputSchema?: z.ZodType;
  options?: WorkflowOptions;
  [key: string]: unknown;
}

class Workflow<TOut = unknown> {
  private readonly steps: Step[] = [];

  constructor(readonly config: WorkflowConfig) {}

  get id(): string {
    return this.config.id;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  then(step: Step<any, any>): this {
    this.steps.push(step);
    return this;
  }

  commit(): this {
    return this;
  }

  async createRun(_options?: unknown) {
    return {
      start: (args: { inputData: unknown; requestContext?: unknown }) => this.run(args),
      /* Mastra's startAsync returns once the run is under way; the result is not awaited. */
      startAsync: async (args: { inputData: unknown; requestContext?: unknown }) => {
        void this.run(args);
        return { runId: crypto.randomUUID() };
      },
    };
  }

  private async run(args: {
    inputData: unknown;
    requestContext?: unknown;
  }): Promise<WorkflowResult<TOut>> {
    const steps: StepRecord = {};
    const initData = this.config.inputSchema
      ? this.config.inputSchema.parse(args.inputData)
      : args.inputData;
    let current: unknown = initData;
    try {
      for (const step of this.steps) {
        const output = await step.execute({
          inputData: current,
          getInitData: () => initData,
          getStepResult: (ref) => steps[typeof ref === "string" ? ref : ref.id]?.output,
          requestContext: args.requestContext,
        });
        steps[step.id] = { status: "success", output };
        current = output;
      }
      return { status: "success", result: current as TOut, steps };
    } catch (error) {
      const failing = this.steps.find((step) => !steps[step.id]);
      if (failing) steps[failing.id] = { status: "failed", error };
      try {
        await this.config.options?.onError?.({ error, steps, getInitData: () => initData });
      } catch {
        /* Mastra logs an onError throw and keeps the original error. */
      }
      return { status: "failed", error, steps };
    }
  }
}

export function createWorkflow<TOut = unknown>(config: WorkflowConfig): Workflow<TOut> {
  return new Workflow<TOut>(config);
}
