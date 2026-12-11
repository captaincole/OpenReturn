/*
 * The answers one Form 8858 still waits for: each part the filer completes
 * (scope.ts) needs its block of the entity fact, and some lines need an answer
 * only in one case. While any is missing, the entity's key is a pending input
 * and the lines that read it are blank.
 */

import type { AccountingPeriod, ForeignDisregardedEntityFactValue } from "../../facts/index.js";
import {
  dastmCurrencyGap,
  substitutesCurrencyForDollar,
  translatesToDollars,
} from "./schedules.js";
import type { Form8858Parts } from "./scope.js";

const isPresent = (value: unknown) => value !== undefined && value !== "";

/* Page 1: the lines every filer completes, the FDE's own lines 1c to 1e, and line 3c for a non-filer tax owner. */
function pageOneMissing(entity: ForeignDisregardedEntityFactValue): string[] {
  const missing: string[] = [];
  // identifying-numbers::b02: an EIN on line 1b(1), or else a reference ID number on line 1b(2).
  if (!isPresent(entity.ein) && !isPresent(entity.referenceId)) missing.push("line 1b");
  if (entity.unit === "disregarded_entity") {
    if (!isPresent(entity.countryAndEntityType)) missing.push("line 1c");
    if ((entity.organizedOn ?? []).length === 0) missing.push("line 1d");
    if (!isPresent(entity.effectiveAsFdeOn)) missing.push("line 1e");
  }
  // line-3b::b01: a non-filer tax owner needs a U.S. identifying number on line 3c(1) or a reference ID on line 3c(2).
  if (
    entity.taxOwner.kind !== "filer" &&
    !isPresent(entity.taxOwner.party.usIdentifyingNumber) &&
    !isPresent(entity.taxOwner.party.referenceId)
  ) {
    missing.push("line 3c");
  }
  return missing;
}

/* Schedule C needs the dollars stated unless the box translates them at the average rate. */
function scheduleCMissing(entity: ForeignDisregardedEntityFactValue): string[] {
  const statement = entity.incomeStatement;
  if (statement === undefined) return ["Schedule C"];
  if (dastmCurrencyGap(entity) !== undefined) return [];
  const dollarsStated =
    entity.usesDastm === true || (translatesToDollars(entity) && statement.translation === "gaap");
  return dollarsStated && statement.usDollars === undefined ? ["Schedule C dollar column"] : [];
}

/* Line 4 asks about remittances: it waits only when line 1 has an amount. */
function scheduleC1Missing(entity: ForeignDisregardedEntityFactValue): string[] {
  const answers = entity.section987;
  if (answers === undefined) return ["Schedule C-1"];
  const remitted = (answers.remittances ?? 0) !== 0;
  return remitted && answers.allRemittancesToDirectOwner === undefined
    ? ["Schedule C-1 line 4"]
    : [];
}

/*
 * "Answer only if the FDE made its election to be treated as disregarded from
 * its owner during the tax year" (face-page-2::b03; 26 CFR 301.7701-3(c)(1)(iii)):
 * the Form 8832 election date (or line 1e's effective date when not separately
 * stated) falls within the entity's annual accounting period.
 */
export function electedThisYear(
  entity: ForeignDisregardedEntityFactValue,
  period: AccountingPeriod,
): boolean {
  if (entity.unit !== "disregarded_entity") return false;
  const date = entity.electionMadeOn ?? entity.effectiveAsFdeOn;
  return date !== undefined && date !== "" && period.begin <= date && date <= period.end;
}

function scheduleGMissing(
  entity: ForeignDisregardedEntityFactValue,
  parts: Form8858Parts,
  period: AccountingPeriod,
) {
  const answers = entity.otherInformation;
  if (answers === undefined) return ["Schedule G"];
  const missing: string[] = [];
  if (electedThisYear(entity, period) && answers.lossClaimedOnElection === undefined) {
    missing.push("Schedule G line 3");
  }
  if (parts.baseErosion && answers.baseErosionReceived === undefined) {
    missing.push("Schedule G line 7");
  }
  if (parts.baseErosion && answers.baseErosionPaid === undefined) {
    missing.push("Schedule G line 8");
  }
  if (parts.intracompany && answers.intracompanyTransactions === undefined) {
    missing.push("Schedule G line 9");
  }
  return missing;
}

/* Line 1 is Schedule C line 14, or the foreign books' net income (schedules.ts scheduleHLine1). */
function scheduleHMissing(entity: ForeignDisregardedEntityFactValue): string[] {
  const earnings = entity.earnings;
  if (earnings === undefined) return ["Schedule H"];
  if (dastmCurrencyGap(entity) !== undefined) return [];
  if (substitutesCurrencyForDollar(entity)) {
    return earnings.dastmIncomeInFunctionalCurrency === undefined ? ["Schedule H line 1"] : [];
  }
  if (entity.usesDastm === true) {
    return entity.incomeStatement?.usDollars === undefined ? ["Schedule H line 1"] : [];
  }
  const fromScheduleC = earnings.booksInUsGaap && entity.incomeStatement !== undefined;
  const fromBooks = !earnings.booksInUsGaap && earnings.netIncomePerForeignBooks !== undefined;
  return fromScheduleC || fromBooks ? [] : ["Schedule H line 1"];
}

/* The parts and lines of this form that wait for an answer; empty when none does. */
export function missingAnswers(
  entity: ForeignDisregardedEntityFactValue,
  parts: Form8858Parts,
  period: AccountingPeriod,
): string[] {
  return [
    ...pageOneMissing(entity),
    ...(parts.scheduleC ? scheduleCMissing(entity) : []),
    ...(parts.scheduleC1 ? scheduleC1Missing(entity) : []),
    ...(parts.scheduleF && entity.balanceSheet === undefined ? ["Schedule F"] : []),
    ...(parts.scheduleG ? scheduleGMissing(entity, parts, period) : []),
    ...(parts.scheduleH ? scheduleHMissing(entity) : []),
  ];
}
