import {
  CA_FILING_STATUS_KEY,
  getQofInvestmentFacts,
  isW2FactKey,
  type W2FactValue,
} from "./facts/index.js";
import { partitionTrades, type PartitionedTrades } from "./federal/8949/partitionTrades.js";
import { qofForm8949FactKeys } from "./federal/8997/lines.js";
import { documentSales } from "./federal/schedule-d/saleDocuments.js";
import type { MustFileResolution } from "./filingInfo.js";
import { incomeInDollars } from "./incomeInDollars.js";
import { sum } from "./money.js";
import { ssnOf, type FilingStatus } from "./values.js";

export interface ResolverInputs {
  facts: ReadonlyArray<{ key: string; value: unknown; category: string }>;
  factByKey: Map<string, unknown>;
  decisionByKey: Map<string, unknown>;
  trades: PartitionedTrades;
}

/* The facts and decisions by key, before the trades are sorted. */
export type RecordedInputs = Pick<ResolverInputs, "factByKey" | "decisionByKey">;

export function makeResolverInputs(opts: {
  facts: ReadonlyArray<{ key: string; value: unknown; category: string }>;
  decisions: ReadonlyArray<{ decisionKey: string; decision: unknown }>;
}): ResolverInputs {
  // Foreign-currency income in dollars, kept to the cent (incomeInDollars.ts).
  const { facts } = incomeInDollars(opts.facts);
  const factByKey = new Map<string, unknown>();
  for (const fact of facts) factByKey.set(fact.key, fact.value);
  const decisionByKey = new Map<string, unknown>();
  for (const decision of opts.decisions) decisionByKey.set(decision.decisionKey, decision.decision);
  // A sale that a document other than Form 1099-B reports is a Form 8949 sale (schedule-d/saleDocuments.ts).
  const documents = documentSales(facts, decisionByKey);
  return {
    facts,
    factByKey,
    decisionByKey,
    trades: partitionTrades(
      [...facts, ...documents.rows],
      new Map([...documents.boxes, ...decisionByKey]),
    ),
  };
}

/*
 * Whose W-2 it is. On a return that is not joint every W-2 is the filer's. On a
 * joint return: the fact's owner when Cade recorded one, else the employee SSN
 * (box a) against the taxpayer's; undefined when neither places it.
 */
export function w2Owner(
  inputs: ResolverInputs,
  w2: W2FactValue,
): "taxpayer" | "spouse" | undefined {
  if (inputs.decisionByKey.get("decisions.scope.filing_status") !== "married_filing_jointly") {
    return "taxpayer";
  }
  if (w2.owner !== undefined) return w2.owner;
  const employee = ssnOf(w2.employee?.ssn);
  const taxpayer = ssnOf(text(inputs, "identity.ssn"));
  if (employee === undefined || taxpayer === undefined) return undefined;
  return employee === taxpayer ? "taxpayer" : "spouse";
}

export function text(inputs: Pick<ResolverInputs, "factByKey">, key: string): string | undefined {
  const value = inputs.factByKey.get(key);
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") {
    throw new Error(
      `resolveFilingInfo: fact "${key}" expected string, got ${typeof value} ` +
        `(value=${JSON.stringify(value).slice(0, 100)}). Re-record this fact as a ` +
        `plain string via record-tax-facts.`,
    );
  }
  return value;
}

export function num(inputs: ResolverInputs, key: string): number | undefined {
  const value = inputs.factByKey.get(key);
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function factsInCategory(
  inputs: ResolverInputs,
  cat: string,
): Array<{ key: string; value: unknown }> {
  return inputs.facts.filter((fact) => fact.category === cat);
}

export function sumW2Box(inputs: ResolverInputs, boxKey: string): number {
  return sum(
    ...factsInCategory(inputs, "wages").map(
      (row) => (row.value as Record<string, unknown>)?.[boxKey],
    ),
  );
}

// No matching facts means 0 (no 1099-INT → no interest), not unknown.
export function sumInvestmentBox(
  inputs: ResolverInputs,
  boxKey: string,
  keyFilter?: (key: string) => boolean,
): number {
  return sum(
    ...factsInCategory(inputs, "investment_income")
      .filter((row) => !keyFilter || keyFilter(row.key))
      .map((row) => (row.value as Record<string, unknown>)?.[boxKey]),
  );
}

export function sumCaSdi(wageRows: Array<{ value: unknown }>): number {
  const box14 = wageRows.flatMap((row) => {
    const entries = (row.value as Record<string, unknown>)?.box14;
    return Array.isArray(entries) ? (entries as Array<Record<string, unknown>>) : [];
  });
  return sum(
    ...box14
      .filter((entry) => typeof entry?.label === "string" && /CA\s*SDI/i.test(entry.label))
      .map((entry) => entry.amount),
  );
}

// A 0 or false is an input; only undefined is missing.
export function missingInputs(required: Record<string, unknown>): string[] {
  return Object.entries(required)
    .filter(([, value]) => value === undefined)
    .map(([key]) => key);
}

export interface MustFileFallback {
  rule: string;
  value: boolean;
  triggeredByFactKeys?: readonly string[];
  triggeredByDecisionKeys?: readonly string[];
}

/*
 * A form whose spec declares `filesWhenItsLines` (filesWhenItsLines.ts) files on
 * the further pass that adds it: the engine sets this key, never a decision Cade
 * records, and the form's resolver lists filesByItsLinesFallback.
 */
export const filesByItsLinesKey = (formId: string): string => `engine.files_by_its_lines.${formId}`;

export function filesByItsLinesFallback(inputs: ResolverInputs, formId: string): MustFileFallback {
  return {
    rule: "fallback: the form's own lines, figured on the settled return, file it (filesWhenItsLines)",
    value: inputs.decisionByKey.get(filesByItsLinesKey(formId)) === true,
  };
}

// An explicit boolean decision wins, even false, so a scenario can opt out of a form.
export function resolveMustFile(
  decisions: Map<string, unknown>,
  opts: { explicitKey: string; fallbacks?: MustFileFallback[] },
): MustFileResolution {
  const decisionKey = opts.explicitKey;
  const explicit = decisions.get(opts.explicitKey);
  if (typeof explicit === "boolean") {
    return {
      decisionKey,
      value: explicit,
      derivation: {
        decidedBy: "engine",
        rule: `explicit decision: ${opts.explicitKey} = ${explicit}`,
        triggeredByFactKeys: [],
        triggeredByDecisionKeys: [opts.explicitKey],
      },
    };
  }
  const fallbacks = opts.fallbacks ?? [];
  for (const fb of fallbacks) {
    if (fb.value === true) {
      return {
        decisionKey,
        value: true,
        derivation: {
          decidedBy: "engine",
          rule: fb.rule,
          triggeredByFactKeys: fb.triggeredByFactKeys ?? [],
          triggeredByDecisionKeys: fb.triggeredByDecisionKeys ?? [],
        },
      };
    }
  }
  if (fallbacks.length > 0) {
    return {
      decisionKey,
      value: false,
      derivation: {
        decidedBy: "engine",
        rule: "no triggering signal (no explicit decision; all fallback signals absent)",
        triggeredByFactKeys: [],
        triggeredByDecisionKeys: [],
      },
    };
  }
  return { decisionKey, value: undefined, derivation: undefined };
}

export function reportableSalesFallbacks(inputs: ResolverInputs): MustFileFallback[] {
  const tradeCount = inputs.trades.short.length + inputs.trades.long.length;
  return [
    {
      rule: `fallback: ${tradeCount} trade fact(s) present`,
      value: tradeCount > 0,
      triggeredByFactKeys: inputs.trades.factKeys,
    },
    {
      rule: "fallback: decisions.scope.has_reportable_sales = true",
      value: inputs.decisionByKey.get("decisions.scope.has_reportable_sales") === true,
      triggeredByDecisionKeys: ["decisions.scope.has_reportable_sales"],
    },
    qofFallback(inputs),
  ];
}

/* A QOF deferral or inclusion of the year is a Form 8949 row (federal/8997/lines.ts). */
function qofFallback(inputs: ResolverInputs): MustFileFallback {
  const keys = qofForm8949FactKeys(
    getQofInvestmentFacts(inputs.facts).map((fact) => ({ ...fact, yearEnd: undefined })),
  );
  return {
    rule: "fallback: a qualified opportunity fund deferral or inclusion (Form 8997)",
    value: keys.length > 0,
    triggeredByFactKeys: keys,
  };
}

const FILING_STATUSES: ReadonlySet<unknown> = new Set<FilingStatus>([
  "single",
  "married_filing_jointly",
  "married_filing_separately",
  "head_of_household",
  "qualifying_surviving_spouse",
]);

export function filingStatusOf(
  inputs: Pick<ResolverInputs, "decisionByKey">,
): FilingStatus | undefined {
  const raw = inputs.decisionByKey.get("decisions.scope.filing_status");
  return FILING_STATUSES.has(raw) ? (raw as FilingStatus) : undefined;
}

/*
 * The California return's filing status: the stated California status when it
 * is a filing status, else the federal one (facts/kinds/caRdp.ts).
 */
export function californiaFilingStatusOf(
  inputs: Pick<ResolverInputs, "factByKey" | "decisionByKey">,
): FilingStatus | undefined {
  const raw = inputs.factByKey.get(CA_FILING_STATUS_KEY);
  return FILING_STATUSES.has(raw) ? (raw as FilingStatus) : filingStatusOf(inputs);
}

export function hasW2(inputs: ResolverInputs): boolean {
  return factsInCategory(inputs, "wages").some((row) => isW2FactKey(row.key));
}
