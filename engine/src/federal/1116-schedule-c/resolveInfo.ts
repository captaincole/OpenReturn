import {
  FOREIGN_TAX_CREDIT_KEYS,
  categoryNamesCountry,
  getContestedForeignTaxFacts,
  getForeignTaxRedeterminationFacts,
  makeForeignTaxOriginalReturnKey,
  makeProvisionalCreditElectionKey,
  type ContestedForeignTaxFact,
  type ForeignTaxOriginalReturnValue,
  type ForeignTaxRedeterminationFact,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1116ScheduleCFilingInfo } from "./filingInfo.js";
import { rateOf, yearOf } from "./lines.js";
import {
  hasPartVAnswers,
  isGap,
  reportsContest,
  scheduleCCopies,
  type ScheduleCCopy,
} from "./plan.js";

const FORM_ID = "form-1116-schedule-c";
const MUST_FILE_KEY = "decisions.scope.must_file_1116_schedule_c";
export const TAX_YEAR = 2025;

/*
 * A redetermination fact that cannot fill its row: no rate, no relation back
 * year, no column 4 date outside the 2-year rule, or box e or f with no country.
 * Cade records it again.
 */
function incomplete({ value }: ForeignTaxRedeterminationFact): boolean {
  const twoYearRule = value.change === "decrease" && value.twoYearRule === true;
  return (
    rateOf(value.originalExchangeRate ?? "") === undefined ||
    yearOf(value.relationBackYearEnd ?? "") === undefined ||
    (!twoYearRule && !value.date) ||
    (categoryNamesCountry(value.category) && !value.categoryCountry) ||
    (value.otherAffectedYears ?? []).some((yearEnd) => yearOf(yearEnd) === undefined)
  );
}

/*
 * A contest that cannot fill its Part V row: an answer of columns 3, 5, 6 and 7,
 * the box of the copy (or its country on line h or i for box e or f) is missing,
 * or a resolved contest names no day it was resolved (column 8). Cade records it again.
 */
const contestIncomplete = (fact: ContestedForeignTaxFact) =>
  !hasPartVAnswers(fact) || (fact.value.resolved && !fact.value.dateResolved);

/* The earlier returns of each copy's relation back and other affected years (Parts III and IV) that are not on file. */
function missingOriginalReturns(copies: readonly ScheduleCCopy[]): string[] {
  const keys = new Set<string>();
  for (const copy of copies) {
    const rows = [
      ...(isGap(copy.partIII) ? [] : copy.partIII),
      ...(isGap(copy.partIV) ? [] : copy.partIV),
    ];
    for (const row of rows) {
      const year = yearOf(row.yearEnd);
      if (row.original === undefined && year !== undefined) {
        keys.add(makeForeignTaxOriginalReturnKey(copy.copyId, year));
      }
    }
  }
  return [...keys];
}

const originalReturnOf = (inputs: ResolverInputs) => (key: string) =>
  inputs.factByKey.get(key) as ForeignTaxOriginalReturnValue | undefined;

/*
 * Who files (irs-1116-schc-inst-2025::sec::who-must-file::b01): "Any taxpayer
 * that has a foreign tax redetermination under section 905(c) must complete
 * this schedule", whether or not it changes the U.S. tax; and each year after a
 * provisional credit election, through the year the contest is resolved, for
 * Part V (purpose-of-schedule::b03). A redetermination fact or a contested tax
 * to report files it; the explicit decision still wins.
 */
export function resolve1116ScheduleCInfo(inputs: ResolverInputs): Form1116ScheduleCFilingInfo {
  const redeterminations = getForeignTaxRedeterminationFacts(inputs.facts);
  const contests = getContestedForeignTaxFacts(inputs.facts).filter(
    (fact) =>
      inputs.factByKey.get(makeProvisionalCreditElectionKey(fact.key)) !== false &&
      reportsContest(fact, TAX_YEAR),
  );
  const triggers = [...redeterminations, ...contests].map((fact) => fact.key);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${redeterminations.length} foreign tax redetermination(s), ${contests.length} contested tax(es) to report`,
        value: triggers.length > 0,
        triggeredByFactKeys: triggers,
      },
    ],
  });
  const filed = { mustFile: { [FORM_ID]: mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { [FORM_ID]: [] } };
  const copies = scheduleCCopies(redeterminations, contests.filter(hasPartVAnswers), {
    claimAccrued: inputs.factByKey.get(FOREIGN_TAX_CREDIT_KEYS.claimAccrued) === true,
    originalReturn: originalReturnOf(inputs),
    taxYear: TAX_YEAR,
  });
  const missing = [
    ...redeterminations.filter(incomplete).map((fact) => fact.key),
    ...contests.filter(contestIncomplete).map((fact) => fact.key),
    ...missingOriginalReturns(copies),
  ];
  return { ...filed, missingInputs: { [FORM_ID]: missing }, form1116ScheduleC: copies };
}
