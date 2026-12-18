/*
 * Replaces cade/src/mastra/canon/client.ts in the desktop bundle: the same
 * exports and error types, but Canon's tools run in-process (core/canonHost.ts
 * registers them) instead of over MCP. With nothing registered, a call fails
 * as unreachable, so a review is stamped review_unreached as on the web.
 */
import type { z } from "zod";
import type { Jurisdiction } from "../../../cade/src/mastra/canon/jurisdictions";
import {
  askRunResultSchema,
  groundRunResultSchema,
  type AskHistoryTurn,
  type AskRunResult,
  type GroundInput,
  type GroundRunResult,
} from "../../../cade/src/mastra/canon/schemas";

export class CanonUnreachableError extends Error {
  readonly name = "CanonUnreachableError";
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
  }
}

export class CanonToolError extends Error {
  readonly name = "CanonToolError";
}

export function isCanonUnreachable(err: unknown): boolean {
  for (let cause = err; cause; cause = (cause as { cause?: unknown }).cause) {
    if ((cause as { name?: string }).name === "CanonUnreachableError") return true;
  }
  return false;
}

export const errorMessage = (err: unknown): string => {
  if (err instanceof Error) return err.message;
  const message = (err as { message?: unknown } | null)?.message;
  return typeof message === "string" ? message : String(err);
};

export type CanonToolRunner = (input: unknown) => Promise<unknown>;

let canonTools: Record<string, CanonToolRunner> = {};

/* core/canonHost.ts registers Canon's tools once the corpus is open. */
export function setCanonTools(tools: Record<string, CanonToolRunner>): void {
  canonTools = tools;
}

export async function callCanon<S extends z.ZodType>(
  name: string,
  input: unknown,
  schema: S,
): Promise<z.infer<S>> {
  const run = canonTools[name];
  if (!run) throw new CanonUnreachableError(`Canon is not running in this app: no tool "${name}"`);
  let raw: unknown;
  try {
    raw = await run(input);
  } catch (err) {
    throw new CanonToolError(`Canon ${name} failed: ${errorMessage(err)}`);
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new CanonToolError(`Canon ${name} returned an unexpected shape: ${parsed.error.message}`);
  }
  return parsed.data;
}

export async function askCanon(input: {
  question: string;
  history: AskHistoryTurn[];
  jurisdictions?: Jurisdiction[];
}): Promise<AskRunResult> {
  return callCanon("run_ask", input, askRunResultSchema);
}

export async function groundCanon(input: GroundInput): Promise<GroundRunResult> {
  return callCanon("run_ground", input, groundRunResultSchema);
}

export async function disconnectCanon(): Promise<void> {
  canonTools = {};
}
