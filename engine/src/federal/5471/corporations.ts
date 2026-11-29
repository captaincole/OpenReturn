/*
 * One Form 5471 for each foreign corporation fact that files: "Complete a
 * separate Form 5471 and all applicable schedules for each applicable foreign
 * corporation" (irs-5471-inst-2025::sec::who-must-file::b01). Each copy knows
 * which schedules its categories complete and which answers they still need.
 */

import {
  getForeignCorporationFacts,
  type ForeignCorporationAmount,
  type ForeignCorporationFact,
  type ForeignCorporationFactValue,
  type ForeignCorporationIncomeStatement,
} from "../../facts/index.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { requiredSchedules, type RequiredSchedules } from "./lines.js";

/* "If the functional currency is the U.S. dollar, complete only the U.S. Dollars column" (Schedule C, Important). */
export const US_DOLLAR_CODE = "USD";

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

/* The Schedule C lines the filer stated. */
function statedLines(statement: ForeignCorporationIncomeStatement): ForeignCorporationAmount[] {
  return Object.values(statement).filter(
    (amount): amount is ForeignCorporationAmount => amount !== undefined,
  );
}

/* Schedule C needs both columns of each stated line, or the U.S. dollars column only. */
function incomeStatementNeeds(fact: ForeignCorporationFactValue): Form5471Need[] {
  const statement = fact.incomeStatement;
  if (statement === undefined) return ["schedule_c"];
  const lines = statedLines(statement);
  const needs: Form5471Need[] = [];
  if (lines.some((amount) => amount.usDollars === undefined)) needs.push("schedule_c_us_dollars");
  const functionalMissing = lines.some((amount) => amount.functionalCurrency === undefined);
  if (!usesUsDollar(fact) && functionalMissing) needs.push("schedule_c_functional_currency");
  return needs;
}

/* The answers the required schedules still need (the chart in lines.ts decides which are required). */
function needsOf(fact: ForeignCorporationFactValue, required: RequiredSchedules): Form5471Need[] {
  const needs: Form5471Need[] = [];
  // Item 1b(2): "A reference ID number ... is required ... only in cases where no EIN was entered in item 1b(1)" (::item-h-person-s-on-whose-behalf-this::b03).
  if (!fact.ein && !fact.referenceId) needs.push("reference_id");
  if (required.scheduleA && fact.stockClasses === undefined) needs.push("schedule_a");
  if (required.scheduleBPartI && fact.usShareholders === undefined) needs.push("schedule_b_part_i");
  if (required.scheduleBPartII && fact.directShareholders === undefined) {
    needs.push("schedule_b_part_ii");
  }
  if (required.schedulesCAndF) needs.push(...incomeStatementNeeds(fact));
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
  const onReturn = facts.filter((fact) => onThisReturn(fact, joint));
  const withoutCopy = onReturn
    .filter((fact) => !hasCategory(fact))
    .map((fact) => ({ key: fact.key, fact: fact.value }));
  const copies = onReturn.filter(hasCategory).map((fact) => {
    const required = requiredSchedules(
      fact.value.categories,
      fact.value.dormantSummaryFiling === true,
    );
    return {
      key: fact.key,
      slug: fact.slug,
      fact: fact.value,
      required,
      needs: needsOf(fact.value, required),
    };
  });
  return { copies, withoutCopy };
}
