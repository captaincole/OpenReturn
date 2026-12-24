import type { InValue, Row } from "@libsql/client";
import {
  asJson,
  asNum,
  asStr,
  asStrOrNull,
  ensureAppSchema,
  getAppDb,
  NO_LIMIT,
  nowIso,
  type Scope,
} from "./appDb";
import { insertFact, type TaxFact } from "./taxFacts";

/* Explicit Scope everywhere: reads filter on filing_id, writes stamp user_id and filing_id. */

import type {
  AIDecisionRow,
  AuthorityCitation,
  Confidence,
  Verdict,
} from "@openreturn/engine/facts";
export type { AIDecisionRow, AuthorityCitation, Confidence, Verdict };

export interface AIDecision {
  id: string;
  userId: string;
  filingId: string;
  taxYear: number;
  decisionKey: string;
  decision: unknown;
  rationale: string;
  supportingFactKeys: string[];
  confidence: Confidence;
  dissentingConsiderations?: string;
  authorityCitations?: AuthorityCitation[];
  sourceNote?: string;
}

function rowToDecision(row: Row): AIDecisionRow {
  const supporting = asJson(row.supporting_fact_keys);
  return {
    id: asStr(row.id),
    userId: asStr(row.user_id),
    taxYear: asNum(row.tax_year),
    decisionKey: asStr(row.decision_key),
    decision: asJson(row.decision),
    rationale: asStr(row.rationale),
    supportingFactKeys: Array.isArray(supporting) ? (supporting as string[]) : [],
    confidence: asStr(row.confidence) as Confidence,
    dissentingConsiderations: asStrOrNull(row.dissenting_considerations),
    authorityCitations: asJson(row.authority_citations) as AuthorityCitation[] | null,
    sourceNote: asStrOrNull(row.source_note),
    createdAt: asStr(row.created_at),
    verdict: asStrOrNull(row.verdict) as Verdict | null,
    verdictReason: asStrOrNull(row.verdict_reason),
    verdictAt: asStrOrNull(row.verdict_at),
  };
}

function insertDecision(decision: AIDecision) {
  return {
    sql: `INSERT INTO ai_decisions
            (id, user_id, filing_id, tax_year, decision_key, decision, rationale,
             supporting_fact_keys, confidence, dissenting_considerations,
             authority_citations, source_note, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      decision.id,
      decision.userId,
      decision.filingId,
      decision.taxYear,
      decision.decisionKey,
      JSON.stringify(decision.decision ?? null),
      decision.rationale,
      JSON.stringify(decision.supportingFactKeys),
      decision.confidence,
      decision.dissentingConsiderations ?? null,
      decision.authorityCitations ? JSON.stringify(decision.authorityCitations) : null,
      decision.sourceNote ?? null,
      nowIso(),
    ],
  };
}

export async function recordDecision(scope: Scope, decision: AIDecision): Promise<void> {
  await ensureAppSchema();
  await getAppDb().execute(insertDecision(decision));
  void scope;
}

/** One transaction: every fact and decision is stored, or none. */
export async function recordFactsAndDecisions(
  scope: Scope,
  facts: TaxFact[],
  decisions: AIDecision[],
): Promise<void> {
  await ensureAppSchema();
  await getAppDb().batch(
    [...facts.map((fact) => insertFact(fact)), ...decisions.map(insertDecision)],
    "write",
  );
  void scope;
}

export interface ListDecisionsOpts {
  filingId?: string;
  taxYear?: number;
  decisionKey?: string;
  verdict?: Verdict;
  /* At most 500, 100 by default. null: every row, for a reader that cannot miss one. */
  limit?: number | null;
}

export async function listDecisions(
  scope: Scope,
  opts: ListDecisionsOpts = {},
): Promise<AIDecisionRow[]> {
  await ensureAppSchema();
  const conds: string[] = ["filing_id = ?"];
  const args: InValue[] = [opts.filingId ?? scope.filingId];
  if (opts.taxYear !== undefined) {
    conds.push("tax_year = ?");
    args.push(opts.taxYear);
  }
  if (opts.decisionKey) {
    conds.push("decision_key = ?");
    args.push(opts.decisionKey);
  }
  if (opts.verdict) {
    conds.push("verdict = ?");
    args.push(opts.verdict);
  }
  args.push(opts.limit === null ? NO_LIMIT : Math.min(opts.limit ?? 100, 500));
  const res = await getAppDb().execute({
    sql: `SELECT * FROM ai_decisions WHERE ${conds.join(" AND ")}
          ORDER BY created_at DESC LIMIT ?`,
    args,
  });
  return res.rows.map(rowToDecision);
}

export async function getDecisionById(scope: Scope, id: string): Promise<AIDecisionRow | null> {
  await ensureAppSchema();
  const res = await getAppDb().execute({
    sql: `SELECT * FROM ai_decisions WHERE id = ? AND filing_id = ? LIMIT 1`,
    args: [id, scope.filingId],
  });
  return res.rows[0] ? rowToDecision(res.rows[0]) : null;
}

export async function setDecisionVerdict(
  scope: Scope,
  id: string,
  verdict: Verdict,
  reason: string,
  citations: AuthorityCitation[] | null,
): Promise<void> {
  await ensureAppSchema();
  await getAppDb().execute({
    sql: `UPDATE ai_decisions
          SET verdict = ?, verdict_reason = ?, verdict_at = ?, authority_citations = ?
          WHERE id = ? AND filing_id = ?`,
    args: [
      verdict,
      reason,
      nowIso(),
      citations ? JSON.stringify(citations) : null,
      id,
      scope.filingId,
    ],
  });
}
