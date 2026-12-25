import type { TaxFactRow } from "@openreturn/engine/facts";

/** What a score needs of a fact. */
export type ScoredFact = Pick<TaxFactRow, "category" | "key" | "value">;

/** What one turn of Cade gave for one document. */
export interface Reading {
  facts: ScoredFact[];
  /** The ingest tools he called, in order. */
  toolCalls: string[];
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  replyText: string;
  error?: string;
}
