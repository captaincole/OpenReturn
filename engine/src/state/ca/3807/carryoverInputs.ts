/*
 * FTB 3807's carryover answers, resolved: the two credit carryovers by their
 * period (zoneCarryoverPeriods.ts) and the LAMBRA NOL rows that are still
 * LAMBRA NOLs in their period. resolveInfo.ts asks the answers listed here.
 */

import {
  CA_CREDIT_LIMITATION_KEYS,
  CA_ENTERPRISE_ZONE_KEYS,
  CA_LAMBRA_KEYS,
  CA_NOL_SUSPENSION_KEYS,
  CA_TTA_KEYS,
  FIRST_LAMBRA_NOL_YEAR,
  getCaLambraNolCarryovers,
  getCaNolCarryoverRows,
  readCaCreditCarryoverPeriodParts,
  readCaEnterpriseZoneNolCarryovers,
  type CaLambraNolCarryover,
  type CaTtaNolCarryoversFactValue,
} from "../../../facts/index.js";
import { num, type ResolverInputs } from "../../../resolverInputs.js";
import {
  answerOf,
  asksHiringPeriodParts,
  asksPre2008NolPeriod,
  asksSalesCreditPeriod,
  asksSalesPeriodParts,
  hiringCreditInPeriod,
  nolRowsInPeriod,
  salesCreditPeriod,
  type ZoneNolRowShape,
} from "../zoneCarryoverPeriods.js";
import { TAX_YEAR } from "./lines.js";

const originationYearOf = (value: unknown) =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  Number.isInteger(value) &&
  value > 0 &&
  value < TAX_YEAR
    ? value
    : undefined;
const statedAmount = (inputs: ResolverInputs, key: string) => {
  const stated = num(inputs, key);
  return stated === undefined ? undefined : Math.max(0, stated);
};

const NOL_ROW: ZoneNolRowShape<CaLambraNolCarryover> = {
  year: (row) => row.yearOfLoss,
  amount: (row) => row.carryover,
  firstYear: FIRST_LAMBRA_NOL_YEAR,
};

/* The answers on the periods of the credits and the losses from before 2008. */
const salesPeriodExtended = (inputs: ResolverInputs) =>
  answerOf(inputs.factByKey.get(CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn));
const nolPeriodExtended = (inputs: ResolverInputs) =>
  answerOf(inputs.factByKey.get(CA_NOL_SUSPENSION_KEYS.deniedOnEarlierReturn));

export const statedHiring = (inputs: ResolverInputs) =>
  statedAmount(inputs, CA_LAMBRA_KEYS.hiringCreditCarryover);
export const statedSalesUse = (inputs: ResolverInputs) =>
  statedAmount(inputs, CA_LAMBRA_KEYS.salesUseTaxCreditCarryover);
export const hiringOriginOf = (inputs: ResolverInputs) =>
  originationYearOf(num(inputs, CA_LAMBRA_KEYS.hiringCreditOriginationYear));

/*
 * DECISION (2026-12-10, by the author, 3807-1): a credit carryover, or a
 * LAMBRA NOL from before 2008, whose period has run out is left out of
 * Schedule Z column (b) and of Worksheet II column (b), not copied from last
 * year's form: a sales or use tax credit with no extension is 0, and the part
 * of a credit carryover the taxpayer states ran out (decision ca-1) is off its
 * line.
 * - Line 9B column (b) is "the total prior year credit carryover from prior
 *   year's Schedule Z, Part II, line 9B, column (g)"
 *   (ca-3807-booklet-2025::sec::part-ii-limitation-of-credits-for-corporations-individuals-estates-and-trusts::b03),
 *   and Worksheet II column (b) is the "Carryover from prior year".
 * - The credit "shall be carried over only to the succeeding 10 taxable years"
 *   (::lambra-credits-carryover-period::b01), and a loss from before 2008 "can
 *   carry the NOL forward 15 years"
 *   (::part-iii-net-operating-loss-nol-carryover-and-deduction::b05); no line
 *   of the form takes an expired amount off.
 * The engine follows the periods: an amount that ran out is no carryover, so
 * nothing is claimed or deducted and nothing carries on. The stated amounts
 * and the answers stay in the facts (zoneCarryoverPeriods.ts).
 *
 * The credit carryovers the form reads; undefined while an amount or an answer waits.
 */
export const hiringCarryoverOf = (inputs: ResolverInputs) =>
  hiringCreditInPeriod(
    statedHiring(inputs),
    hiringOriginOf(inputs),
    readCaCreditCarryoverPeriodParts(inputs.factByKey.get(CA_LAMBRA_KEYS.hiringCreditPeriodParts)),
  );
export const salesUseCarryoverOf = (inputs: ResolverInputs) =>
  salesCreditPeriod(
    statedSalesUse(inputs),
    salesPeriodExtended(inputs),
    readCaCreditCarryoverPeriodParts(
      inputs.factByKey.get(CA_LAMBRA_KEYS.salesUseTaxCreditPeriodParts),
    ),
  );

/*
 * Loss years of positive FTB 3805V, FTB 3805Z, or FTB 3809 NOL carryovers on
 * the return, read through facts/index.ts helpers to avoid form-to-form import
 * cycles (3807-F16).
 */
function otherCaliforniaNolYears(inputs: ResolverInputs): Set<number> {
  const years = new Set<number>();
  if (inputs.decisionByKey.get("decisions.scope.must_file_3805v") !== false) {
    for (const row of getCaNolCarryoverRows(inputs.facts) ?? []) {
      if (row.carryoverFrom2024 > 0) years.add(row.yearOfLoss);
    }
  }
  if (inputs.decisionByKey.get("decisions.scope.must_file_3805z") !== false) {
    const ezRows = readCaEnterpriseZoneNolCarryovers(
      inputs.factByKey.get(CA_ENTERPRISE_ZONE_KEYS.nolCarryovers),
    );
    for (const row of ezRows ?? []) {
      if (row.amount > 0) years.add(row.yearOfLoss);
    }
  }
  if (inputs.decisionByKey.get("decisions.scope.must_file_3809") !== false) {
    const ttaRaw = inputs.factByKey.get(CA_TTA_KEYS.nolCarryovers) as
      Partial<CaTtaNolCarryoversFactValue> | undefined;
    for (const row of Array.isArray(ttaRaw?.rows) ? ttaRaw.rows : []) {
      if (typeof row?.lossYear === "number" && (row?.carryover ?? 0) > 0) years.add(row.lossYear);
    }
  }
  return years;
}

/* The rows above 0 that share a year of loss with another California NOL carryover. */
const sharedYearRows = (rows: CaLambraNolCarryover[], inputs: ResolverInputs) => {
  const otherYears = otherCaliforniaNolYears(inputs);
  return rows.filter((row) => row.carryover > 0 && otherYears.has(row.yearOfLoss));
};

/*
 * DECISION (2026-12-11, by the author, 3807-2): a LAMBRA NOL that shares its
 * year of loss with another California NOL carryover (FTB 3805V, 3805Z or
 * 3809) stays on Worksheet II only when the taxpayer designated that loss a
 * LAMBRA NOL on the original return for the year; the other carryover is left
 * as stated.
 * - The booklet: "If you elected and designated the carryover category
 *   (general or specific, EZ, or LAMBRA NOL) on the original tax return for
 *   the year of a loss ... The election is irrevocable. If you elected the
 *   LAMBRA NOL deduction, you are prohibited by law from carrying over any
 *   other type of NOL, relating to LAMBRA activities, from this year"
 *   (ca-3807-booklet-2025::sec::part-iii-net-operating-loss-nol-carryover-and-deduction::b06).
 * - R&TC 17276.7(d): the loss figured under that section "shall be the only
 *   net operating loss allowed to be carried over from that taxable year"
 *   (ca-rtc-2025::sec::s17276.7::d); the section is the Pierce's disease loss,
 *   for losses of 2001 and 2002 only (::f), and the LAMBRA section, former
 *   R&TC 17276.4, is not in the library.
 * The engine follows the booklet: only another loss "relating to LAMBRA
 * activities" is barred, and the designation, made once for each year, says
 * which category the LAMBRA activities' loss is. "No" leaves the row out (it
 * is not a LAMBRA NOL); "yes" keeps it, and another carryover of the year is
 * the taxpayer's statement of a loss from other activities.
 *
 * The NOL rows the form reads: in their period (decision 3807-1) and
 * designated LAMBRA NOLs; undefined while the rows or an answer wait.
 */
export function nolCarryoversOf(inputs: ResolverInputs): CaLambraNolCarryover[] | undefined {
  const rows = nolRowsInPeriod(
    getCaLambraNolCarryovers(inputs.facts),
    NOL_ROW,
    nolPeriodExtended(inputs),
  );
  if (rows === undefined) return undefined;
  const shared = sharedYearRows(rows, inputs);
  if (shared.some((row) => typeof row.designatedLambraNol !== "boolean")) return undefined;
  return rows.filter((row) => !shared.includes(row) || row.designatedLambraNol === true);
}

/* The NOL rows in their period, with every answer not stated yet read as an extension. */
export const nolRowsKeptWhileAsking = (inputs: ResolverInputs) =>
  nolRowsInPeriod(
    getCaLambraNolCarryovers(inputs.facts),
    NOL_ROW,
    nolPeriodExtended(inputs) ?? true,
  );

/* A row in its period that shares its year with another NOL carryover has no designation yet. */
export const designationMissing = (inputs: ResolverInputs): boolean =>
  sharedYearRows(nolRowsKeptWhileAsking(inputs) ?? [], inputs).some(
    (row) => typeof row.designatedLambraNol !== "boolean",
  );

/* The period answers and parts asked and not stated: each only with a carryover it settles. */
export function periodAnswersMissing(inputs: ResolverInputs): string[] {
  const sales = statedSalesUse(inputs);
  const extended = salesPeriodExtended(inputs);
  const asksNol = asksPre2008NolPeriod(getCaLambraNolCarryovers(inputs.facts), NOL_ROW);
  const asked: Array<[boolean, string]> = [
    [
      asksSalesCreditPeriod(sales) && extended === undefined,
      CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn,
    ],
    [
      asksSalesPeriodParts(sales, extended) && salesUseCarryoverOf(inputs) === undefined,
      CA_LAMBRA_KEYS.salesUseTaxCreditPeriodParts,
    ],
    [
      asksHiringPeriodParts(statedHiring(inputs), hiringOriginOf(inputs)) &&
        hiringCarryoverOf(inputs) === undefined,
      CA_LAMBRA_KEYS.hiringCreditPeriodParts,
    ],
    [
      asksNol && nolPeriodExtended(inputs) === undefined,
      CA_NOL_SUSPENSION_KEYS.deniedOnEarlierReturn,
    ],
  ];
  return asked.filter(([asks]) => asks).map(([, key]) => key);
}

/*
 * The credit carryover keys above 0 that are still within their period; an
 * answer not stated yet keeps the carryover, so the form files and asks it.
 */
export function creditKeysInPeriod(inputs: ResolverInputs): string[] {
  const mayBeAboveZero = (stated: number | undefined, inPeriod: number | undefined) =>
    (stated ?? 0) > 0 && (inPeriod === undefined || inPeriod > 0);
  const hiring = mayBeAboveZero(statedHiring(inputs), hiringCarryoverOf(inputs)?.amount);
  const salesUse = mayBeAboveZero(statedSalesUse(inputs), salesUseCarryoverOf(inputs)?.amount);
  return [
    ...(hiring ? [CA_LAMBRA_KEYS.hiringCreditCarryover] : []),
    ...(salesUse ? [CA_LAMBRA_KEYS.salesUseTaxCreditCarryover] : []),
  ];
}
