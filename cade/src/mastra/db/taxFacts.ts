import type { InValue, Row } from "@libsql/client";
import {
  asJson,
  asNum,
  asStr,
  asStrOrNull,
  ensureAppSchema,
  getAppDb,
  nowIso,
  type Scope,
} from "./appDb";
import { assertNoTokenValue } from "./idVault";

/* Explicit Scope everywhere: reads filter on filing_id, writes stamp user_id and filing_id. */

import type { TaxFactRow } from "@openreturn/engine/facts";
export type { TaxFactRow };

export interface TaxFact {
  id: string;
  userId: string;
  filingId: string;
  taxYear: number;
  category: string;
  key: string;
  value: unknown;
  sourceNote?: string;
}

function rowToFact(row: Row): TaxFactRow {
  return {
    id: asStr(row.id),
    userId: asStr(row.user_id),
    taxYear: asNum(row.tax_year),
    category: asStr(row.category),
    key: asStr(row.fact_key),
    value: asJson(row.fact_value),
    sourceNote: asStrOrNull(row.source_note),
    createdAt: asStr(row.created_at),
  };
}

/* tax_facts and assumptions share one shape: one SQL path writes and reads both. */
export type FactTable = "tax_facts" | "assumptions";

function insertFact(scope: Scope, fact: TaxFact, table: FactTable = "tax_facts") {
  /* A token left in a value would stop every later evaluation of the filing (idVault.ts). */
  assertNoTokenValue(fact.key, fact.value);
  return {
    sql: `INSERT INTO ${table}
            (id, user_id, filing_id, tax_year, category, fact_key, fact_value, source_note, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      fact.id,
      scope.userId,
      scope.filingId,
      fact.taxYear,
      fact.category,
      fact.key,
      JSON.stringify(fact.value ?? null),
      fact.sourceNote ?? null,
      nowIso(),
    ],
  };
}

export async function recordFact(scope: Scope, fact: TaxFact): Promise<void> {
  await ensureAppSchema();
  await getAppDb().execute(insertFact(scope, fact));
}

/** One transaction: every row is stored, or none. */
export async function recordFacts(
  scope: Scope,
  facts: TaxFact[],
  table: FactTable = "tax_facts",
): Promise<void> {
  await ensureAppSchema();
  await getAppDb().batch(
    facts.map((fact) => insertFact(scope, fact, table)),
    "write",
  );
}

export interface ListFactsOpts {
  filingId?: string;
  taxYear?: number;
  category?: string;
  limit?: number;
}

export async function listFacts(
  scope: Scope,
  opts: ListFactsOpts = {},
  table: FactTable = "tax_facts",
): Promise<TaxFactRow[]> {
  await ensureAppSchema();
  if (opts.filingId !== undefined && opts.filingId !== scope.filingId) return [];
  const conds: string[] = ["filing_id = ?", "user_id = ?"];
  const args: InValue[] = [scope.filingId, scope.userId];
  if (opts.taxYear !== undefined) {
    conds.push("tax_year = ?");
    args.push(opts.taxYear);
  }
  if (opts.category) {
    conds.push("category = ?");
    args.push(opts.category);
  }
  args.push(Math.min(opts.limit ?? 100, 2000));
  const res = await getAppDb().execute({
    sql: `SELECT * FROM ${table} WHERE ${conds.join(" AND ")}
          ORDER BY created_at DESC LIMIT ?`,
    args,
  });
  return res.rows.map(rowToFact);
}

export async function listFactsByKeys(
  scope: Scope,
  taxYear: number,
  keys: string[],
): Promise<TaxFactRow[]> {
  if (keys.length === 0) return [];
  await ensureAppSchema();
  const placeholders = keys.map(() => "?").join(",");
  const res = await getAppDb().execute({
    sql: `SELECT * FROM tax_facts
          WHERE filing_id = ? AND user_id = ? AND tax_year = ? AND fact_key IN (${placeholders})
          ORDER BY created_at DESC`,
    args: [scope.filingId, scope.userId, taxYear, ...keys],
  });
  // tax_facts is append-only; collapse to the latest row per fact_key.
  const latest = new Map<string, TaxFactRow>();
  for (const row of res.rows) {
    const key = asStr(row.fact_key);
    if (latest.has(key)) continue;
    latest.set(key, rowToFact(row));
  }
  return Array.from(latest.values());
}

export interface OpenQuestion {
  id: string;
  userId: string;
  filingId: string;
  question: string;
  context?: string;
  /* Set by the review workflow, so the decision can be reviewed again once the user answers. */
  decisionId?: string;
}

export interface OpenQuestionRow {
  id: string;
  userId: string;
  status: string;
  question: string;
  context: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

function rowToQuestion(row: Row): OpenQuestionRow {
  return {
    id: asStr(row.id),
    userId: asStr(row.user_id),
    status: asStr(row.status),
    question: asStr(row.question),
    context: asStrOrNull(row.context),
    createdAt: asStr(row.created_at),
    resolvedAt: asStrOrNull(row.resolved_at),
  };
}

export async function noteQuestion(scope: Scope, question: OpenQuestion): Promise<void> {
  await ensureAppSchema();
  await getAppDb().execute({
    sql: `INSERT INTO open_questions
            (id, user_id, filing_id, status, question, context, decision_id, created_at)
          VALUES (?, ?, ?, 'open', ?, ?, ?, ?)`,
    args: [
      question.id,
      question.userId,
      question.filingId,
      question.question,
      question.context ?? null,
      question.decisionId ?? null,
      nowIso(),
    ],
  });
  void scope;
}

export async function listOpenQuestions(
  scope: Scope,
  status: "open" | "resolved" | "all" = "open",
): Promise<OpenQuestionRow[]> {
  await ensureAppSchema();
  const conds = ["filing_id = ?"];
  const args: InValue[] = [scope.filingId];
  if (status !== "all") {
    conds.push("status = ?");
    args.push(status);
  }
  const res = await getAppDb().execute({
    sql: `SELECT * FROM open_questions WHERE ${conds.join(" AND ")}
          ORDER BY created_at DESC LIMIT 200`,
    args,
  });
  return res.rows.map(rowToQuestion);
}

export async function resolveQuestion(scope: Scope, id: string): Promise<void> {
  await ensureAppSchema();
  await getAppDb().execute({
    sql: `UPDATE open_questions SET status = 'resolved', resolved_at = ?
          WHERE id = ? AND filing_id = ?`,
    args: [nowIso(), id, scope.filingId],
  });
}
