/*
 * One Form 5471 for each foreign corporation fact that files: "Complete a
 * separate Form 5471 and all applicable schedules for each applicable foreign
 * corporation" (irs-5471-inst-2025::sec::who-must-file::b01). Each copy knows
 * which schedules its categories complete and which answers they still need.
 */

import {
  getForeignCorporationEarningsAndProfitsFacts,
  getForeignCorporationFacts,
  nineDigitsOf,
  type ForeignCorporationAmount,
  type ForeignCorporationFact,
  type ForeignCorporationFactValue,
  type ForeignCorporationIncomeStatement,
} from "../../facts/index.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { requiredSchedules, type RequiredSchedules } from "./lines.js";

/* "If the functional currency is the U.S. dollar, complete only the U.S. Dollars column" (Schedule C, Important). */
export const US_DOLLAR_CODE = "USD";

/* Prohibited placeholder text in items 1b(1)–1b(3) (irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b06). */
const REFUSED_IDENTIFIERS: ReadonlySet<string> = new Set(["APPLIED FOR", "FOREIGNUS"]);
const MAX_REFERENCE_ID_LENGTH = 50;

export const hasNonBlankText = (value: string | undefined): value is string =>
  value !== undefined && value.trim() !== "";

const isAlphanumericAscii = (value: string): boolean => {
  if (value.length === 0) return false;
  for (const ch of value) {
    const ok = (ch >= "0" && ch <= "9") || (ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z");
    if (!ok) return false;
  }
  return true;
};

/*
 * Item 1b(1): blank/whitespace-only prints blank; "FOREIGNUS", "APPLIED FOR",
 * or any non-9-digit string is rejected (::item-h-person-s-on-whose-behalf-this::b06).
 */
export function validatedEin(ein: string | undefined): string | Unsupported | undefined {
  if (!hasNonBlankText(ein)) return undefined;
  const trimmed = ein.trim();
  if (REFUSED_IDENTIFIERS.has(trimmed.toUpperCase()) || nineDigitsOf(trimmed) === undefined) {
    return unsupported(
      `Foreign corporation EIN "${trimmed}" in item 1b(1) is not a valid 9-digit EIN ("FOREIGNUS" and "APPLIED FOR" are not permitted; irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b06).`,
    );
  }
  return ein;
}

/*
 * Item 1b(2): alphanumeric only, no special characters or spaces, at most 50
 * characters, and never "FOREIGNUS" or "APPLIED FOR" (::item-h-person-s-on-whose-behalf-this::b05, b06).
 */
export function validatedReferenceId(
  referenceId: string | undefined,
  item = "1b(2)",
): string | Unsupported | undefined {
  if (!hasNonBlankText(referenceId)) return undefined;
  if (
    REFUSED_IDENTIFIERS.has(referenceId.trim().toUpperCase()) ||
    !isAlphanumericAscii(referenceId) ||
    referenceId.length > MAX_REFERENCE_ID_LENGTH
  ) {
    return unsupported(
      `Reference ID "${referenceId}" in item ${item} is invalid: it must be alphanumeric with no spaces or special characters, at most 50 characters, and not "FOREIGNUS" or "APPLIED FOR" (irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b05, b06).`,
    );
  }
  return referenceId;
}

/* Item 1b(3): every previous reference ID must obey the same reference ID rules. */
export function validatedPreviousReferenceIds(
  ids: readonly string[] | undefined,
): string | Unsupported | undefined {
  if (ids === undefined || ids.length === 0) return undefined;
  for (const id of ids) {
    if (!hasNonBlankText(id)) {
      return unsupported(
        "Item 1b(3) contains a blank previous reference ID number (irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b05).",
      );
    }
    const check = validatedReferenceId(id, "1b(3)");
    if (typeof check === "object") return check;
  }
  return ids.join(" ");
}

/* An answer a copy still needs: each one keeps the fact key in the form's missingInputs. */
export type Form5471Need =
  | "reference_id"
  | "schedule_a"
  | "schedule_b_part_i"
  | "schedule_b_part_ii"
  | "schedule_c"
  | "schedule_c_us_dollars"
  | "schedule_c_functional_currency"
  | "schedule_f"
  | "schedule_g"
  | "schedule_i";

export interface Form5471Copy {
  key: string;
  slug: string;
  fact: ForeignCorporationFactValue;
  /* True when the corporation uses DASTM (either on the main fact or on its separate Schedule H fact). */
  usesDastm: boolean;
  required: RequiredSchedules;
  needs: Form5471Need[];
}

export interface Form5471Totals {
  /* The corporations whose Form 5471 files, in the order recorded: one printed copy each. */
  copies: Form5471Copy[];
  /*
   * The filer's corporations on this return with no category, so no copy: every
   * exception applies, or another person files the form for the filer (item H
   * of that person's form). Their Schedule I answers still matter to this return.
   */
  withoutCopy: Array<{ key: string; fact: ForeignCorporationFactValue }>;
}

export const usesUsDollar = (fact: ForeignCorporationFactValue) =>
  fact.functionalCurrency === US_DOLLAR_CODE;

/*
 * Schedule C's Functional Currency column is suppressed only for a non-DASTM
 * USD corporation: under DASTM (26 CFR 1.985-3), functionalCurrency is "USD"
 * while Schedule C still reports local hyperinflationary currency amounts in
 * the Functional Currency column (irs-5471-inst-2025::sec::schedule-c::b01).
 */
export const needsScheduleCFunctionalCurrency = (
  fact: ForeignCorporationFactValue,
  usesDastm = fact.usesDastm === true,
) => !usesUsDollar(fact) || usesDastm;

/* The Schedule C lines the filer stated. */
function statedLines(statement: ForeignCorporationIncomeStatement): ForeignCorporationAmount[] {
  return Object.values(statement).filter(
    (amount): amount is ForeignCorporationAmount => amount !== undefined,
  );
}

/* Schedule C needs both columns of each stated line, or the U.S. dollars column only. */
function incomeStatementNeeds(
  fact: ForeignCorporationFactValue,
  usesDastm: boolean,
): Form5471Need[] {
  const statement = fact.incomeStatement;
  if (statement === undefined) return ["schedule_c"];
  const lines = statedLines(statement);
  const needs: Form5471Need[] = [];
  if (lines.some((amount) => amount.usDollars === undefined)) needs.push("schedule_c_us_dollars");
  const functionalMissing = lines.some((amount) => amount.functionalCurrency === undefined);
  if (needsScheduleCFunctionalCurrency(fact, usesDastm) && functionalMissing) {
    needs.push("schedule_c_functional_currency");
  }
  return needs;
}

/* The answers the required schedules still need (the chart in lines.ts decides which are required). */
function needsOf(
  fact: ForeignCorporationFactValue,
  required: RequiredSchedules,
  usesDastm: boolean,
): Form5471Need[] {
  const needs: Form5471Need[] = [];
  // Item 1b(2): "A reference ID number ... is required ... only in cases where no EIN was entered in item 1b(1)" (::item-h-person-s-on-whose-behalf-this::b03).
  if (!hasNonBlankText(fact.ein) && !hasNonBlankText(fact.referenceId)) needs.push("reference_id");
  if (required.scheduleA && fact.stockClasses === undefined) needs.push("schedule_a");
  if (required.scheduleBPartI && fact.usShareholders === undefined) needs.push("schedule_b_part_i");
  if (required.scheduleBPartII && fact.directShareholders === undefined) {
    needs.push("schedule_b_part_ii");
  }
  if (required.schedulesCAndF) needs.push(...incomeStatementNeeds(fact, usesDastm));
  if (required.schedulesCAndF && fact.balanceSheet === undefined) needs.push("schedule_f");
  if (required.scheduleG && fact.otherInformation === undefined) needs.push("schedule_g");
  if (required.scheduleI && fact.shareholderIncome === undefined) needs.push("schedule_i");
  return needs;
}

/*
 * The spouse's corporation is on this return only when the return is joint.
 * A corporation on the return files a Form 5471 when the filer is in a
 * category for it.
 */
function onThisReturn(fact: ForeignCorporationFact, joint: boolean): boolean {
  return fact.value.owner !== "spouse" || joint;
}

const hasCategory = (fact: ForeignCorporationFact) => (fact.value.categories ?? []).length > 0;

/* Every copy from the facts, or undefined with no foreign corporation fact. */
export function form5471Totals(inputs: ResolverInputs): Form5471Totals | undefined {
  const facts = getForeignCorporationFacts(inputs.facts);
  if (facts.length === 0) return undefined;
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const dastmSlugs = new Set(
    getForeignCorporationEarningsAndProfitsFacts(inputs.facts)
      .filter((fact) => fact.value.usesDastm === true)
      .map((fact) => fact.slug),
  );
  const onReturn = facts.filter((fact) => onThisReturn(fact, joint));
  const withoutCopy = onReturn
    .filter((fact) => !hasCategory(fact))
    .map((fact) => ({ key: fact.key, fact: fact.value }));
  const copies = onReturn.filter(hasCategory).map((fact) => {
    const usesDastm = fact.value.usesDastm === true || dastmSlugs.has(fact.slug);
    const required = requiredSchedules(
      fact.value.categories,
      fact.value.dormantSummaryFiling === true,
    );
    return {
      key: fact.key,
      slug: fact.slug,
      fact: fact.value,
      usesDastm,
      required,
      needs: needsOf(fact.value, required, usesDastm),
    };
  });
  return { copies, withoutCopy };
}
