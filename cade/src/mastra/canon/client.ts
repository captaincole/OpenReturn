/*
 * The only path from Cade to Canon: Cade imports none of Canon's code. The app that runs both
 * gives Cade two calls, run_ask and run_ground (desktop/src/canonHost/index.ts).
 * CanonUnreachableError: no Canon answered, so a retry is the fix. With no calls given, every
 * call ends this way, and a review is stamped review_unreached.
 * CanonToolError: Canon ran and failed, so a retry likely fails again.
 */
import type { z } from "zod";
import type { Jurisdiction } from "./jurisdictions";
import {
  askRunResultSchema,
  groundRunResultSchema,
  type AskHistoryTurn,
  type AskRunResult,
  type GroundInput,
  type GroundRunResult,
} from "./schemas";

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

/* `signal` aborts at the time limit: Canon then stops its model call and starts no other. */
export type CanonToolRunner = (input: unknown, signal: AbortSignal) => Promise<unknown>;

let canonTools: Record<string, CanonToolRunner> = {};

/* The app gives the calls when a judge model is connected, and takes them away when it is not. */
export function setCanonTools(tools: Record<string, CanonToolRunner>): void {
  canonTools = tools;
}

/* Reviews run one at a time: a hung one stops the rest. A slower call needs fewer iterations, not a higher cap. */
const CALL_TIMEOUT_MS = 300_000;

function runWithTimeLimit(
  run: CanonToolRunner,
  input: unknown,
  name: string,
  cancelled?: AbortSignal,
): Promise<unknown> {
  const stop = new AbortController();
  const signal = cancelled ? AbortSignal.any([stop.signal, cancelled]) : stop.signal;
  let timer: ReturnType<typeof setTimeout>;
  const expired = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const late = new CanonUnreachableError(`Canon ${name} did not answer in 5 minutes`);
      reject(late);
      stop.abort(late);
    }, CALL_TIMEOUT_MS);
  });
  return Promise.race([run(input, signal), expired]).finally(() => clearTimeout(timer));
}

export async function callCanon<S extends z.ZodType>(
  name: string,
  input: unknown,
  schema: S,
  cancelled?: AbortSignal,
): Promise<z.infer<S>> {
  const run = canonTools[name];
  if (!run) throw new CanonUnreachableError(`Canon is not running in this app: no tool "${name}"`);
  let raw: unknown;
  try {
    raw = await runWithTimeLimit(run, input, name, cancelled);
  } catch (err) {
    if (isCanonUnreachable(err)) throw err;
    throw new CanonToolError(`Canon ${name} failed: ${errorMessage(err)}`);
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new CanonToolError(`Canon ${name} returned an unexpected shape: ${parsed.error.message}`);
  }
  return parsed.data;
}

export async function askCanon(
  input: {
    question: string;
    history: AskHistoryTurn[];
    /** The jurisdictions to search; Canon searches all of them when unset. */
    jurisdictions?: Jurisdiction[];
  },
  cancelled?: AbortSignal,
): Promise<AskRunResult> {
  return callCanon("run_ask", input, askRunResultSchema, cancelled);
}

/** `cancelled` stops the judges: the return was deleted. */
export async function groundCanon(
  input: GroundInput,
  cancelled?: AbortSignal,
): Promise<GroundRunResult> {
  return callCanon("run_ground", input, groundRunResultSchema, cancelled);
}
