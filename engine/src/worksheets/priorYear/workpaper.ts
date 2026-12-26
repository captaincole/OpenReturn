/*
 * Consolidated Prior-Year Workpaper: a pure derived view over EvaluatedScenario
 * (same pattern as deductionsView and incomeSoFar) that gives Cade and the UI a
 * clean summary of what was pulled from last year's return:
 *   1. Ingested 2024 forms, headline numbers, and 1040 income breakdown
 *   2. 2024 activity signals (digital assets, foreign accounts, forms present, suggested topics)
 *   3. Derived 2025 facts currently feeding the 2025 engine
 *   4. Mutable carryforward candidates (filing status, address, occupation,
 *      dependents) with automatic 2024-vs-2025 diff status
 *   5. Pending entity-scoped carryovers (K-1s, rentals, Schedule C businesses)
 *   6. Recurring 2024 payers/activities for the 2025 intake checklist
 *   7. Cross-check warnings
 */

import {
  PRIOR_YEAR_RETURN_KEYS,
  type PriorYearBusinessCarryover,
  type PriorYearDependent,
  type PriorYearEntityCarryoversFactValue,
  type PriorYearForm1040FactValue,
  type PriorYearForm1040Lines,
  type PriorYearForm540FactValue,
  type PriorYearK1Carryover,
  type PriorYearRecurringSourcesFactValue,
  type PriorYearRentalCarryover,
  type PriorYearSchedule1FactValue,
  type TaxFactRow,
} from "../../facts/index.js";
import type { FilingInfo } from "../../filingInfo.js";
import { resolvePriorYearFacts, type DerivedPriorYearFact } from "./resolvePriorYearFacts.js";

export type CarryforwardStatus = "unconfirmed" | "matches_current" | "changed_in_current";

export interface CarryforwardCandidate {
  field: string;
  label: string;
  priorValue: string;
  currentValue: string | null;
  status: CarryforwardStatus;
}

export interface PriorYearIncomeRow {
  line: string;
  label: string;
  amount: number;
}

export interface PriorYearActivitySignals {
  digitalAssets: boolean | null;
  foreignAccounts: boolean;
  householdEmployee: boolean;
  formsPresent: string[];
  suggestedTopics: string[];
}

export interface PriorYearWorkpaper {
  hasPriorYearReturn: boolean;
  returnYear: number | null;
  jurisdictions: Array<"federal" | "CA">;
  formsIngested: Array<{ key: string; sourceNote: string | null }>;
  headline: {
    federalAgi: number | null;
    federalTotalTax: number | null;
    federalOverpaymentApplied: number | null;
    federalItemized: boolean | null;
    caAgi: number | null;
    caTotalTax: number | null;
    caOverpaymentApplied: number | null;
  };
  incomeBreakdown: PriorYearIncomeRow[];
  activitySignals: PriorYearActivitySignals;
  derivedFacts: DerivedPriorYearFact[];
  carryforwardCandidates: CarryforwardCandidate[];
  dependentsFromPriorYear: PriorYearDependent[];
  entityCarryovers: {
    k1s: PriorYearK1Carryover[];
    rentals: PriorYearRentalCarryover[];
    businesses: PriorYearBusinessCarryover[];
  };
  recurringSources: PriorYearRecurringSourcesFactValue | null;
  warnings: string[];
}

const INCOME_LINE_SPECS: Array<[keyof PriorYearForm1040Lines, string, string]> = [
  ["line1z", "1z", "Wages, salaries, tips"],
  ["line2a", "2a", "Tax-exempt interest"],
  ["line2b", "2b", "Taxable interest"],
  ["line3a", "3a", "Qualified dividends"],
  ["line3b", "3b", "Ordinary dividends"],
  ["line4b", "4b", "IRA distributions (taxable)"],
  ["line5b", "5b", "Pensions & annuities (taxable)"],
  ["line6b", "6b", "Social Security (taxable)"],
  ["line7", "7", "Capital gain or (loss)"],
  ["line8", "8", "Other income (Schedule 1)"],
  ["line9", "9", "Total income"],
  ["line10", "10", "Adjustments to income"],
  ["line11", "11", "Adjusted gross income (AGI)"],
];

const SCHEDULE_1_PART1_SPECS: Array<[keyof PriorYearSchedule1FactValue, string, string]> = [
  ["line1", "Sched 1 · 1", "Taxable state/local tax refund"],
  ["line2a", "Sched 1 · 2a", "Alimony received"],
  ["line3", "Sched 1 · 3", "Business income (Schedule C)"],
  ["line4", "Sched 1 · 4", "Other gains or (losses) (Form 4797)"],
  ["line5", "Sched 1 · 5", "Rentals, royalties & K-1s (Schedule E)"],
  ["line6", "Sched 1 · 6", "Farm income (Schedule F)"],
  ["line7", "Sched 1 · 7", "Unemployment compensation"],
  ["line8z", "Sched 1 · 8", "Other Schedule 1 income"],
];

function schedule1BreakdownRows(
  schedule1: PriorYearSchedule1FactValue | undefined,
): PriorYearIncomeRow[] {
  if (!schedule1) return [];
  const rows: PriorYearIncomeRow[] = [];
  for (const [key, line, label] of SCHEDULE_1_PART1_SPECS) {
    const amount = schedule1[key];
    if (typeof amount === "number" && amount !== 0) rows.push({ line, label, amount });
  }
  return rows;
}

function buildIncomeBreakdown(
  form1040: PriorYearForm1040FactValue | undefined,
  schedule1: PriorYearSchedule1FactValue | undefined,
): PriorYearIncomeRow[] {
  if (!form1040) return [];
  const sched1Rows = schedule1BreakdownRows(schedule1);
  const rows: PriorYearIncomeRow[] = [];
  for (const [key, line, label] of INCOME_LINE_SPECS) {
    if (key === "line8" && sched1Rows.length > 0) {
      rows.push(...sched1Rows);
      continue;
    }
    const amount = form1040.lines[key];
    if (typeof amount === "number" && amount !== 0) {
      rows.push({ line, label, amount });
    }
  }
  return rows;
}

function addSchedule1AndFormTopics(
  topics: string[],
  schedule1: PriorYearSchedule1FactValue | undefined,
  forms: ReadonlySet<string>,
  recurring: PriorYearRecurringSourcesFactValue | null,
): void {
  if (schedule1?.line7) topics.push("Unemployment compensation (1099-G)");
  if (schedule1?.line13) topics.push("HSA deduction (Form 8889)");
  if (schedule1?.line21) topics.push("Student loan interest (Form 1098-E)");
  if (forms.has("form_6251") || forms.has("schedule_p_ca")) {
    topics.push("Alternative Minimum Tax / ISO exercises (Form 6251)");
  }
  if (forms.has("form_1116")) topics.push("Foreign tax credit (Form 1116)");
  if (forms.has("form_2441")) topics.push("Child & dependent care (Form 2441)");
  if (recurring?.hasHouseholdEmployee || forms.has("schedule_h")) {
    topics.push("Household employee (Schedule H)");
  }
  if (recurring?.hasForeignAccounts) {
    topics.push("Foreign financial accounts (Schedule B Part III)");
  }
}

function buildSuggestedTopics(
  form1040: PriorYearForm1040FactValue | undefined,
  schedule1: PriorYearSchedule1FactValue | undefined,
  recurring: PriorYearRecurringSourcesFactValue | null,
  entities: PriorYearEntityCarryoversFactValue | undefined,
): string[] {
  const forms = new Set(recurring?.formsPresent ?? []);
  const lines = form1040?.lines ?? {};
  const topics: string[] = [];
  if (form1040?.digitalAssets === true) {
    topics.push("Digital assets / crypto activity (2024 Form 1040 checked Yes)");
  }
  if (lines.line1z) topics.push("W-2 wages");
  if (lines.line2b || lines.line3b || forms.has("schedule_b")) {
    topics.push("Interest & dividends (1099-INT / 1099-DIV)");
  }
  if (lines.line7 || forms.has("schedule_d") || forms.has("form_8949")) {
    topics.push("Stock / investment sales (Schedule D / Form 8949)");
  }
  if (lines.line4b || lines.line5b) topics.push("Retirement distributions (1099-R)");
  if (lines.line6b) topics.push("Social Security benefits (SSA-1099)");
  if (form1040?.itemized === true || forms.has("schedule_a")) {
    topics.push("Itemized deductions (Schedule A)");
  }
  if (schedule1?.line3 || forms.has("schedule_c") || (entities?.businesses?.length ?? 0) > 0) {
    topics.push("Self-employment business (Schedule C)");
  }
  if (
    schedule1?.line5 ||
    forms.has("schedule_e") ||
    (entities?.rentals?.length ?? 0) > 0 ||
    (entities?.k1s?.length ?? 0) > 0
  ) {
    topics.push("Rentals or K-1 pass-throughs (Schedule E)");
  }
  addSchedule1AndFormTopics(topics, schedule1, forms, recurring);
  return topics;
}

function formatAddress(address: PriorYearForm1040FactValue["address"]): string | null {
  if (!address) return null;
  const parts = [address.street, address.apt, address.city, address.state, address.zip].filter(
    (part): part is string => Boolean(part && part.trim()),
  );
  return parts.length > 0 ? parts.join(", ") : null;
}

function currentAddressFromInfo(filingInfo: FilingInfo): string | null {
  const parts = [
    filingInfo.homeAddressLine1,
    filingInfo.homeAddressApt,
    filingInfo.homeAddressCity,
    filingInfo.homeAddressState,
    filingInfo.homeAddressZip,
  ].filter((part): part is string => Boolean(part && part.trim()));
  return parts.length > 0 ? parts.join(", ") : null;
}

function compareText(
  field: string,
  label: string,
  priorValue: string | null | undefined,
  currentValue: string | null | undefined,
): CarryforwardCandidate | null {
  if (!priorValue) return null;
  const normalizedPrior = priorValue.trim().toLowerCase();
  const current = currentValue?.trim() || null;
  if (!current) {
    return { field, label, priorValue, currentValue: null, status: "unconfirmed" };
  }
  const status: CarryforwardStatus =
    current.toLowerCase() === normalizedPrior ? "matches_current" : "changed_in_current";
  return { field, label, priorValue, currentValue: current, status };
}

function buildCandidates(
  form1040: PriorYearForm1040FactValue | undefined,
  filingInfo: FilingInfo,
): CarryforwardCandidate[] {
  if (!form1040) return [];
  const raw = [
    compareText("filing_status", "Filing status", form1040.filingStatus, filingInfo.filingStatus),
    compareText(
      "address",
      "Home address",
      formatAddress(form1040.address),
      currentAddressFromInfo(filingInfo),
    ),
    compareText(
      "taxpayer_occupation",
      "Taxpayer occupation",
      form1040.taxpayer?.occupation,
      filingInfo.taxpayerOccupation,
    ),
    compareText(
      "spouse_occupation",
      "Spouse occupation",
      form1040.spouse?.occupation,
      filingInfo.spouseOccupation,
    ),
  ];
  return raw.filter((item): item is CarryforwardCandidate => item !== null);
}

function buildHeadline(
  form1040: PriorYearForm1040FactValue | undefined,
  form540: PriorYearForm540FactValue | undefined,
): PriorYearWorkpaper["headline"] {
  return {
    federalAgi: form1040?.lines.line11 ?? null,
    federalTotalTax: form1040?.lines.line24 ?? null,
    federalOverpaymentApplied: form1040?.lines.line36 ?? null,
    federalItemized: form1040?.itemized ?? null,
    caAgi: form540?.lines.line17 ?? null,
    caTotalTax: form540?.lines.line64 ?? null,
    caOverpaymentApplied: form540?.lines.line98 ?? null,
  };
}

export function priorYearWorkpaper(scenario: {
  facts: readonly TaxFactRow[];
  filingInfo: FilingInfo;
}): PriorYearWorkpaper {
  /* A form that a replaced return left behind is null. */
  const priorRows = scenario.facts.filter(
    (fact) => fact.key.startsWith("prior_year_return.") && fact.value !== null,
  );
  const byKey = new Map<string, TaxFactRow>(priorRows.map((fact) => [fact.key, fact]));
  const form1040 = byKey.get(PRIOR_YEAR_RETURN_KEYS.form1040)?.value as
    PriorYearForm1040FactValue | undefined;
  const schedule1 = byKey.get(PRIOR_YEAR_RETURN_KEYS.schedule1)?.value as
    PriorYearSchedule1FactValue | undefined;
  const form540 = byKey.get(PRIOR_YEAR_RETURN_KEYS.form540)?.value as
    PriorYearForm540FactValue | undefined;
  const entities = byKey.get(PRIOR_YEAR_RETURN_KEYS.entityCarryovers)?.value as
    PriorYearEntityCarryoversFactValue | undefined;
  const recurring = (byKey.get(PRIOR_YEAR_RETURN_KEYS.recurringSources)?.value ??
    null) as PriorYearRecurringSourcesFactValue | null;

  const resolved = resolvePriorYearFacts([...scenario.facts], scenario.filingInfo);
  const jurisdictions: Array<"federal" | "CA"> = [];
  if (form1040) jurisdictions.push("federal");
  if (form540) jurisdictions.push("CA");

  return {
    hasPriorYearReturn: priorRows.length > 0,
    returnYear: form1040?.returnYear ?? form540?.returnYear ?? null,
    jurisdictions,
    formsIngested: priorRows.map((row) => ({ key: row.key, sourceNote: row.sourceNote })),
    headline: buildHeadline(form1040, form540),
    incomeBreakdown: buildIncomeBreakdown(form1040, schedule1),
    activitySignals: {
      digitalAssets: form1040?.digitalAssets ?? null,
      foreignAccounts: Boolean(recurring?.hasForeignAccounts),
      householdEmployee: Boolean(recurring?.hasHouseholdEmployee),
      formsPresent: recurring?.formsPresent ?? [],
      suggestedTopics: buildSuggestedTopics(form1040, schedule1, recurring, entities),
    },
    derivedFacts: resolved.derived,
    carryforwardCandidates: buildCandidates(form1040, scenario.filingInfo),
    dependentsFromPriorYear: form1040?.dependents ?? [],
    entityCarryovers: {
      k1s: entities?.k1s ?? [],
      rentals: entities?.rentals ?? [],
      businesses: entities?.businesses ?? [],
    },
    recurringSources: recurring,
    warnings: resolved.warnings,
  };
}
