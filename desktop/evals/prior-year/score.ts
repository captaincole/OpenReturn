import type {
  PriorYearForm1040FactValue,
  PriorYearForm540FactValue,
  PriorYearRecurringSourcesFactValue,
  PriorYearSchedule1FactValue,
} from "@openreturn/engine/facts";
import * as engineFacts from "@openreturn/engine/facts";
import type { PriorYearEvalCase } from "./cases.ts";

/* The test runner loads the engine as CommonJS, with every name on `default`; Vitest does not. */
const { PRIOR_YEAR_RETURN_KEYS } =
  (engineFacts as { default?: typeof engineFacts }).default ?? engineFacts;

export interface ReadFact {
  key: string;
  value: unknown;
}

export interface FieldCheck {
  field: string;
  expected: unknown;
  actual: unknown;
  ok: boolean;
}

function checkEqual(checks: FieldCheck[], field: string, expected: unknown, actual: unknown): void {
  checks.push({ field, expected, actual, ok: actual === expected });
}

function checkRecordLines(
  checks: FieldCheck[],
  prefix: string,
  expectedLines: Record<string, number> | undefined,
  actualRecord: Record<string, unknown> | undefined,
): void {
  for (const [line, expectedVal] of Object.entries(expectedLines ?? {})) {
    checkEqual(checks, `${prefix}.${line}`, expectedVal, actualRecord?.[line]);
  }
}

function scoreMeta(
  checks: FieldCheck[],
  exp: PriorYearEvalCase["expected"],
  form1040: PriorYearForm1040FactValue | undefined,
  recurring: PriorYearRecurringSourcesFactValue | undefined,
  formsDetected: readonly string[],
): void {
  checkEqual(checks, "returnYear", exp.returnYear, form1040?.returnYear);
  if (exp.filingStatus !== undefined) {
    checkEqual(checks, "filingStatus", exp.filingStatus, form1040?.filingStatus);
  }
  if (exp.itemized !== undefined) checkEqual(checks, "itemized", exp.itemized, form1040?.itemized);
  if (exp.hasForeignAccounts !== undefined) {
    checkEqual(
      checks,
      "hasForeignAccounts",
      exp.hasForeignAccounts,
      Boolean(recurring?.hasForeignAccounts),
    );
  }
  for (const name of exp.dependentFirstNames ?? []) {
    const found = (form1040?.dependents ?? []).some((dep) =>
      dep.firstName?.toLowerCase().includes(name.toLowerCase()),
    );
    checkEqual(checks, `dependent.${name}`, true, found);
  }
  for (const formCode of exp.mustDetectForms ?? []) {
    checkEqual(checks, `triage.${formCode}`, true, formsDetected.includes(formCode));
  }
}

/** Compares what was read, and what the engine makes of it, with the return as filed. */
export function scoreCase(
  testCase: PriorYearEvalCase,
  written: readonly ReadFact[],
  derivedMap: ReadonlyMap<string, unknown>,
  formsDetected: readonly string[],
): FieldCheck[] {
  const byKey = new Map(written.map((row) => [row.key, row.value]));
  const form1040 = byKey.get(PRIOR_YEAR_RETURN_KEYS.form1040) as
    PriorYearForm1040FactValue | undefined;
  const schedule1 = byKey.get(PRIOR_YEAR_RETURN_KEYS.schedule1) as
    PriorYearSchedule1FactValue | undefined;
  const form540 = byKey.get(PRIOR_YEAR_RETURN_KEYS.form540) as
    PriorYearForm540FactValue | undefined;
  const recurring = byKey.get(PRIOR_YEAR_RETURN_KEYS.recurringSources) as
    PriorYearRecurringSourcesFactValue | undefined;

  const checks: FieldCheck[] = [];
  const exp = testCase.expected;
  scoreMeta(checks, exp, form1040, recurring, formsDetected);
  checkRecordLines(checks, "1040", exp.form1040Lines, form1040?.lines as Record<string, unknown>);
  checkRecordLines(
    checks,
    "sched1",
    exp.schedule1Lines,
    schedule1 as unknown as Record<string, unknown>,
  );
  checkRecordLines(checks, "540", exp.form540Lines, form540?.lines as Record<string, unknown>);
  for (const [key, expectedVal] of Object.entries(exp.derived2025 ?? {})) {
    checkEqual(checks, `derived.${key}`, expectedVal, derivedMap.get(key));
  }
  return checks;
}
