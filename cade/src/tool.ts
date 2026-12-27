/*
 * A tool of Cade: its name for the model, the shape of its input, and what it does. The app
 * checks the input against the schema before it calls execute (desktop/src/core/agent.ts).
 */
import type { z } from "zod";

/** For whom a tool runs. The app puts it on every call. */
export interface CadeRequestContext {
  /** The user's id (app.db `users.id`). */
  userId: string;
  /** The user's email: the engine's authEmail enrichment. */
  userEmail: string | null;
}

export interface ToolContext {
  requestContext?: CadeRequestContext;
}

export interface CadeTool<Input extends z.ZodType = z.ZodType, Output = unknown> {
  id: string;
  description: string;
  inputSchema: Input;
  outputSchema?: z.ZodType<Output>;
  execute(input: z.infer<Input>, context?: ToolContext): Promise<Output>;
}

/** Gives execute the types of the tool's own schemas. */
export const createTool = <Input extends z.ZodType, Output>(
  tool: CadeTool<Input, Output>,
): CadeTool<Input, Output> => tool;
