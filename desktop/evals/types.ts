/* The shape of an eval, and of what a run of it gives. */
import type { ModelConfig } from "../src/core/llm";
import type { DesktopKernel } from "../src/kernel/types";

export type EvalScope = "short" | "full";

/** What Cade read of one document. */
export interface EvalRow {
  id: string;
  name: string;
  /** The share of the values that are right; null when he recorded nothing. */
  share: number | null;
  seconds: number;
  wrong: { field: string; expected: unknown; got: unknown }[];
  /** Why nothing was recorded, or what else a person should know. */
  note?: string;
  /** All that the report needs. */
  detail: unknown;
}

export interface EvalCase {
  id: string;
  name: string;
  run(tools: { kernel: DesktopKernel; model: ModelConfig }): Promise<EvalRow>;
}

export interface EvalDefinition {
  id: string;
  title: string;
  /** What it measures, for a person who never ran it. */
  about: string;
  /** What each scope reads, and how long it took on Claude Haiku. */
  scopes: Record<EvalScope, string>;
  load(options: { scope: EvalScope; filter?: string; repeat: number }): Promise<EvalCase[]>;
}

export type RunStatus = "running" | "completed" | "stopped" | "failed";

export interface EvalRun {
  id: string;
  evalId: string;
  model: string;
  scope: EvalScope;
  status: RunStatus;
  startedAt: string;
  durationMs: number;
  total: number;
  rows: EvalRow[];
  /** What Cade reads now; null when the run has ended. */
  current: string | null;
  /** When he began it; null when none is read. */
  currentSince: number | null;
  error: string | null;
  /** The project committed this result: it did not run on this computer. */
  published?: boolean;
}

/** Fetches a document that evalFiles.ts serves; null when it is not on this computer. */
export async function evalFile(path: string): Promise<Uint8Array | null> {
  const response = await fetch(`/eval-files/${path.split("/").map(encodeURIComponent).join("/")}`);
  return response.ok ? new Uint8Array(await response.arrayBuffer()) : null;
}

/** The mean of what was read, the count of perfect ones, and of those with nothing recorded. */
export function scoreOf(rows: readonly EvalRow[]) {
  const read = rows.flatMap((row) => (row.share === null ? [] : [row.share]));
  return {
    mean: read.length > 0 ? read.reduce((sum, share) => sum + share, 0) / read.length : null,
    perfect: read.filter((share) => share === 1).length,
    read: read.length,
    notRead: rows.length - read.length,
  };
}
