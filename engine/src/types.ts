/*
 * Pure aggregation (sums, math, table lookups) lives in code. A
 * classification or judgment ALWAYS reads an ai_decisions row, even when
 * the answer is obvious.
 */

import type { AIDecisionRow, TaxFactRow } from "./facts/rows.js";
import type { FilingInfo } from "./filingInfo.js";
import { incomeInDollars } from "./incomeInDollars.js";

export interface EngineDerivation {
  decidedBy: "engine";
  rule: string;
  triggeredByFactKeys: readonly string[];
  triggeredByDecisionKeys: readonly string[];
}

export type DerivationResult<T> = DerivationOk<T> | DerivationBlocked;

export interface DerivationOk<T> {
  ok: true;
  value: T;
  rationale: string;
  supportingFactKeys: string[];
  decisionKey?: string;
}

export interface DerivationBlocked {
  ok: false;
  reason: string;
  missingDecisionKey?: string;
  missingFactKeys?: string[];
  /** An engine gap: Cade does not ask the user, and a line that reads it is blank behind it (gapsOnRead.ts). */
  unsupported?: boolean;
  /** A gap that a reading line counts as nothing: see assumedNone(). */
  assumedNone?: boolean;
  /** A blank line that read a gap: the gap it is behind (gapsOnRead.ts). Not a gap of its own. */
  behindGap?: GapRoot;
}

/* The line where a gap starts, and its reason. */
export interface GapRoot {
  fieldId: string;
  reason: string;
}

export const ok = <T>(
  value: T,
  rationale: string,
  supportingFactKeys: string[],
  decisionKey?: string,
): DerivationOk<T> => ({ ok: true, value, rationale, supportingFactKeys, decisionKey });

export const blocked = (
  reason: string,
  opts: { decisionKey?: string; factKeys?: string[] } = {},
): DerivationBlocked => ({
  ok: false,
  reason,
  missingDecisionKey: opts.decisionKey,
  missingFactKeys: opts.factKeys,
});

/* An engine gap with its reason: a blocked result that a binding may return, as is AskAgain. */
export type Unsupported = DerivationBlocked & { unsupported: true };

export const unsupported = (reason: string): Unsupported => ({
  ok: false,
  reason,
  unsupported: true,
});

/*
 * Recorded answers that cannot all be right: the line waits, and each answer is
 * asked again (pendingInputs.ts), because the engine cannot tell which is wrong.
 * For a contradiction that only computed lines show; a resolver lists the others.
 */
export type AskAgain = DerivationBlocked & { missingFactKeys: string[] };

export const askAgain = (reason: string, factKeys: string[]): AskAgain => ({
  ok: false,
  reason,
  missingFactKeys: factKeys,
});

/*
 * A gap on a line that the engine has no input for: the line is a gap on
 * every return where no fact or answer says the item exists, so on most
 * returns nothing applies. The line itself shows the gap, and a line that
 * reads it counts it as nothing. A line that reads any other gap is a gap.
 */
export const assumedNone = (reason: string): Unsupported => ({
  ...unsupported(reason),
  assumedNone: true,
});

export interface DerivationContext {
  taxYear: number;
  facts: FactsView;
  decisions: DecisionsView;
  filingInfo?: FilingInfo;
  /** Unused: cross-form reads go through EngineContext.fieldResult. */
  formValues?: (formId: string, fieldId: string) => DerivationResult<unknown> | undefined;
}

export interface FactsView {
  get(key: string): TaxFactRow | undefined;
  byKeyPrefix(prefix: string): TaxFactRow[];
  byCategory(category: string): TaxFactRow[];
  all(): TaxFactRow[];
}

export interface DecisionsView {
  get(key: string): AIDecisionRow | undefined;
  byKeyPrefix(prefix: string): AIDecisionRow[];
}

export type Category =
  | "personal_info" // taxpayer name, SSN, address, DOB (form-header fields)
  | "filing_scope" // filing status, residency, must-file decisions
  | "income" // wages, dividends, capital gains, withholding
  | "deductions_credits" // standard deduction, taxable income, tax, credits, payments
  | "other";

export type FieldValueType =
  "numeric" | "single_select" | "multi_select" | "text" | "boolean" | "date";

export interface BaseFormField<V = unknown> {
  fieldId: string;
  label: string;
  category: Category;
  valueType: FieldValueType;
  result: DerivationResult<V>;
  reads?: string[];
}

export type AnyFormField = BaseFormField & { formFieldKind: string };

export interface EvaluatedForm<F extends BaseFormField = AnyFormField> {
  formId: string;
  jurisdiction: string; // "federal" | "state-ca" | …
  title: string;
  taxYear: number;
  mustFile: DerivationResult<boolean>;
  mustFileDerivation?: EngineDerivation;
  missingInputs: string[];
  fields: F[];
}

/* Foreign-currency income reads in dollars, kept to the cent (incomeInDollars.ts). */
export function makeFactsView(recorded: TaxFactRow[]): FactsView {
  const rows = incomeInDollars(recorded).facts;
  const byKey = new Map(rows.map((row) => [row.key, row]));
  return {
    get: (key) => byKey.get(key),
    byKeyPrefix: (prefix) => rows.filter((row) => row.key.startsWith(prefix)),
    byCategory: (category) => rows.filter((row) => row.category === category),
    all: () => rows,
  };
}

export function makeDecisionsView(rows: AIDecisionRow[]): DecisionsView {
  const byKey = new Map(rows.map((row) => [row.decisionKey, row]));
  return {
    get: (key) => byKey.get(key),
    byKeyPrefix: (prefix) => rows.filter((row) => row.decisionKey.startsWith(prefix)),
  };
}
