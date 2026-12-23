/*
 * Stands in for @mastra/core/tools when the desktop bundles Cade's tool files.
 * A tool stays the plain object Cade wrote; core/cade.ts validates its input
 * and calls execute(input, { requestContext }) the way Mastra does.
 */
import type { z } from "zod";

export interface ToolExecutionContext {
  requestContext?: { get(key: string): unknown };
  [key: string]: unknown;
}

export interface Tool<TIn extends z.ZodType = z.ZodType, TOut = unknown> {
  id: string;
  description: string;
  inputSchema?: TIn;
  outputSchema?: z.ZodType;
  execute?: (input: z.infer<TIn>, context?: ToolExecutionContext) => Promise<TOut>;
  [key: string]: unknown;
}

export function createTool<T extends Tool<any, any>>(definition: T): T {
  return definition;
}
