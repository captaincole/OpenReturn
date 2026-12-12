import {
  CA_CREDIT_LIMITATION_KEYS,
  CA_NOL_SUSPENSION_KEYS,
  CA_TTA_FIRST_LOSS_YEAR,
  CA_TTA_KEYS,
  CA_TTA_LAST_LOSS_YEAR,
  CA_TTA_OWN_BUSINESS_LINES,
  readCaCreditCarryoverPeriodParts,
  type CaTtaApportionmentFactValue,
  type CaTtaBusinessFactValue,
  type CaTtaBusinessIncomeFactValue,
  type CaTtaIncomeItem,
  type CaTtaNolCarryoversFactValue,
} from "../../../facts/index.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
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
import type { Form3809FilingInfo, TtaInputs } from "./filingInfo.js";
import { TAX_YEAR, type ApportionmentInputs, type NolRow } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3809";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const amountOf = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const originationYearOf = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) && value > 0 && value < TAX_YEAR
    ? value
    : undefined;
const filled = (value: unknown) => typeof value === "string" && value.trim() !== "";
const isShare = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;

/*
 * Items B to D and the four-digit 1987 SIC code are required whenever FTB 3809
 * files ("only taxpayers with establishments in these industry codes qualify
 * for the TTA tax incentives",
 * ca-3809-booklet-2025::sec::standard-industrial-classification-manual-1987-edition-partial-listing::b03).
 * Operators also complete statutory reporting items E to H
 * (::form-ftb-3809-instructions-for-items-a-through-h::b01).
 */
function businessOf(inputs: ResolverInputs): CaTtaBusinessFactValue | undefined {
  const raw = inputs.factByKey.get(CA_TTA_KEYS.business) as
    Partial<CaTtaBusinessFactValue> | undefined;
  if (raw === undefined || (raw.role !== "operator" && raw.role !== "investor")) return undefined;
  if (![raw.businessName, raw.businessAddress, raw.areaName, raw.sicCode].every(filled)) {
    return undefined;
  }
  if (
    raw.role === "operator" &&
    (!filled(raw.principalBusinessActivityCode) ||
      ![raw.employeesInTta, raw.grossAnnualReceipts, raw.totalAssetValue].every(
        (value) => amountOf(value) !== undefined,
      ))
  ) {
    return undefined;
  }
  return raw as CaTtaBusinessFactValue;
}

/* Worksheet I, Section A: wholly within the TTA, or all four amounts. */
function apportionmentOf(inputs: ResolverInputs): ApportionmentInputs | undefined {
  const raw = inputs.factByKey.get(CA_TTA_KEYS.apportionment) as
    Partial<CaTtaApportionmentFactValue> | undefined;
  if (raw === undefined || typeof raw.whollyWithinTta !== "boolean") return undefined;
  if (raw.whollyWithinTta) {
    return {
      whollyWithinTta: true,
      propertyCalifornia: 0,
      propertyTta: 0,
      payrollCalifornia: 0,
      payrollTta: 0,
    };
  }
  const amounts = [raw.propertyCalifornia, raw.propertyTta, raw.payrollCalifornia, raw.payrollTta];
  if (!amounts.every((amount) => amountOf(amount) !== undefined)) return undefined;
  const [propertyCalifornia, propertyTta, payrollCalifornia, payrollTta] = amounts as number[];
  return { whollyWithinTta: false, propertyCalifornia, propertyTta, payrollCalifornia, payrollTta };
}

const ownBusiness = (item: CaTtaIncomeItem) => CA_TTA_OWN_BUSINESS_LINES.includes(item.line);

/*
 * A row is complete with its line, a finite amount and, unless it is a row of
 * the taxpayer's own business, a percentage from 0 to 1.
 */
function itemComplete(item: Partial<CaTtaIncomeItem>): boolean {
  if (typeof item.amount !== "number" || !Number.isFinite(item.amount)) return false;
  if (item.line === undefined) return false;
  if (item.ttaPercentage !== undefined) return isShare(item.ttaPercentage);
  return ownBusiness(item as CaTtaIncomeItem);
}

/* Worksheet I, Section B, or undefined while a row is not complete. */
function incomeItemsOf(inputs: ResolverInputs): CaTtaIncomeItem[] | undefined {
  const raw = inputs.factByKey.get(CA_TTA_KEYS.businessIncome) as
    Partial<CaTtaBusinessIncomeFactValue> | undefined;
  if (raw === undefined || !Array.isArray(raw.items)) return undefined;
  return raw.items.every(itemComplete) ? raw.items : undefined;
}

/* Worksheet II column (b): one row a year from 2001 to 2012; the rows above 0. */
function nolRowsOf(inputs: ResolverInputs): NolRow[] | undefined {
  const raw = inputs.factByKey.get(CA_TTA_KEYS.nolCarryovers) as
    Partial<CaTtaNolCarryoversFactValue> | undefined;
  if (raw === undefined || !Array.isArray(raw.rows)) return undefined;
  const years = raw.rows.map((row) => row.lossYear);
  const valid = raw.rows.every(
    (row) =>
      Number.isInteger(row.lossYear) &&
      row.lossYear >= CA_TTA_FIRST_LOSS_YEAR &&
      row.lossYear <= CA_TTA_LAST_LOSS_YEAR &&
      amountOf(row.carryover) !== undefined,
  );
  if (!valid || new Set(years).size !== years.length) return undefined;
  return raw.rows.filter((row) => row.carryover > 0);
}

const NOL_ROW: ZoneNolRowShape<NolRow> = {
  year: (row) => row.lossYear,
  amount: (row) => row.carryover,
  firstYear: CA_TTA_FIRST_LOSS_YEAR,
};

/* The answers on the periods of the sales or use tax credit and the losses from before 2008. */
const salesPeriodExtended = (inputs: ResolverInputs) =>
  answerOf(inputs.factByKey.get(CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn));
const nolPeriodExtended = (inputs: ResolverInputs) =>
  answerOf(inputs.factByKey.get(CA_NOL_SUSPENSION_KEYS.deniedOnEarlierReturn));
const statedSales = (inputs: ResolverInputs) =>
  amountOf(num(inputs, CA_TTA_KEYS.salesUseTaxCreditCarryover));

const statedHiring = (inputs: ResolverInputs) =>
  amountOf(num(inputs, CA_TTA_KEYS.hiringCreditCarryover));
const hiringOriginOf = (inputs: ResolverInputs) =>
  originationYearOf(num(inputs, CA_TTA_KEYS.hiringCreditOriginationYear));

/*
 * DECISION (2026-12-10, by the author, 3809-1): a credit carryover, or a TTA
 * NOL from before 2008, whose period has run out is left out of Schedule Z
 * column (b) and of Worksheet II column (b), not copied from last year's
 * form: a sales or use tax credit with no extension is 0, and the part of a
 * credit carryover the taxpayer states ran out (decision ca-1) is off its line.
 * - Line 9B column (b) is "the total prior year credit carryover from prior
 *   year's Schedule Z, Part II, line 9B, column (g)"
 *   (ca-3809-booklet-2025::sec::part-ii-limitation-of-credits-for-corporations-individuals-estates-and-trusts::b03),
 *   and Worksheet II column (b) is the "Carryover from prior year".
 * - The credit "shall be carried over only to the succeeding 10 taxable years"
 *   (::targeted-tax-area-tta-credits-carryover-period::b01), and a loss from
 *   before 2008 "can carry the NOL forward 15 years"
 *   (::part-iii-net-operating-loss-nol-carryover-and-deduction::b05); no line
 *   of the form takes an expired amount off.
 * The engine follows the periods: an amount that ran out is no carryover, so
 * nothing is claimed or deducted and nothing carries on. The stated amounts
 * and the answers stay in the facts (zoneCarryoverPeriods.ts).
 *
 * The carryovers the form reads; undefined while an amount or an answer waits.
 */
const salesCarryoverOf = (inputs: ResolverInputs) =>
  salesCreditPeriod(
    statedSales(inputs),
    salesPeriodExtended(inputs),
    readCaCreditCarryoverPeriodParts(
      inputs.factByKey.get(CA_TTA_KEYS.salesUseTaxCreditPeriodParts),
    ),
  );
const hiringCarryoverOf = (inputs: ResolverInputs) =>
  hiringCreditInPeriod(
    statedHiring(inputs),
    hiringOriginOf(inputs),
    readCaCreditCarryoverPeriodParts(inputs.factByKey.get(CA_TTA_KEYS.hiringCreditPeriodParts)),
  );
/* `asked`: how an extension answer not stated yet reads, undefined (wait) or true (keep the row so it is asked). */
const nolCarryoversOf = (inputs: ResolverInputs, asked?: true) =>
  nolRowsInPeriod(nolRowsOf(inputs), NOL_ROW, nolPeriodExtended(inputs) ?? asked);

/* The period answers and parts asked and not stated: each only with a carryover it settles. */
function periodAnswersMissing(inputs: ResolverInputs): string[] {
  const sales = statedSales(inputs);
  const extended = salesPeriodExtended(inputs);
  const asksNol = asksPre2008NolPeriod(nolRowsOf(inputs), NOL_ROW);
  const asked: Array<[boolean, string]> = [
    [
      asksSalesCreditPeriod(sales) && extended === undefined,
      CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn,
    ],
    [
      asksSalesPeriodParts(sales, extended) && salesCarryoverOf(inputs) === undefined,
      CA_TTA_KEYS.salesUseTaxCreditPeriodParts,
    ],
    [
      asksHiringPeriodParts(statedHiring(inputs), hiringOriginOf(inputs)) &&
        hiringCarryoverOf(inputs) === undefined,
      CA_TTA_KEYS.hiringCreditPeriodParts,
    ],
    [
      asksNol && nolPeriodExtended(inputs) === undefined,
      CA_NOL_SUSPENSION_KEYS.deniedOnEarlierReturn,
    ],
  ];
  return asked.filter(([asks]) => asks).map(([, key]) => key);
}

/* Above 0, or not settled yet: a carryover still to claim or to ask about. */
const mayBeAboveZero = (stated: number | undefined, inPeriod: number | undefined) =>
  (stated ?? 0) > 0 && (inPeriod === undefined || inPeriod > 0);

/*
 * The fact keys that put a TTA carryover on the return: a credit carryover or
 * an NOL carryover above 0 that is still within its period. Schedule P (540)
 * counts the credit (creditCount.ts).
 */
export function ttaCarryoverFactKeys(inputs: ResolverInputs): string[] {
  const nol = nolCarryoversOf(inputs, true) ?? [];
  const hiring = mayBeAboveZero(statedHiring(inputs), hiringCarryoverOf(inputs)?.amount);
  const sales = mayBeAboveZero(statedSales(inputs), salesCarryoverOf(inputs)?.amount);
  return [
    ...(hiring ? [CA_TTA_KEYS.hiringCreditCarryover] : []),
    ...(sales ? [CA_TTA_KEYS.salesUseTaxCreditCarryover] : []),
    ...(nol.length > 0 ? [CA_TTA_KEYS.nolCarryovers] : []),
  ];
}

/* The credit carryover keys above 0: code 210 is one credit on Schedule P (540). */
export function ttaCreditFactKeys(inputs: ResolverInputs): string[] {
  return ttaCarryoverFactKeys(inputs).filter((key) => key !== CA_TTA_KEYS.nolCarryovers);
}

/* The answers the form reads that are missing or not complete, before the period answers. */
function missingOf(tta: TtaInputs): string[] {
  const items = tta.incomeItems;
  const needsSectionA =
    tta.business?.role === "operator" ||
    (items ?? []).some((item) => item.ttaPercentage === undefined);
  const hasNol = (tta.nolRows ?? []).some((row) => row.carryover > 0);
  return [
    ...(tta.business === undefined ? [CA_TTA_KEYS.business] : []),
    ...(needsSectionA && tta.apportionment === undefined ? [CA_TTA_KEYS.apportionment] : []),
    ...(items === undefined ? [CA_TTA_KEYS.businessIncome] : []),
    ...(tta.hiringCarryover === undefined ? [CA_TTA_KEYS.hiringCreditCarryover] : []),
    ...((tta.hiringCarryover ?? 0) > 0 && tta.hiringCreditOriginationYear === undefined
      ? [CA_TTA_KEYS.hiringCreditOriginationYear]
      : []),
    ...(tta.salesCarryover === undefined ? [CA_TTA_KEYS.salesUseTaxCreditCarryover] : []),
    ...(tta.nolRows === undefined ? [CA_TTA_KEYS.nolCarryovers] : []),
    ...(hasNol && tta.worksheetIIItemizedDeductions === undefined
      ? [CA_TTA_KEYS.worksheetIIItemizedDeductions]
      : []),
  ];
}

/* The form's missing answers: the stated amounts as stated, then the period answers and parts. */
function missingOfForm(inputs: ResolverInputs, tta: TtaInputs): string[] {
  const stated = {
    ...tta,
    hiringCarryover: statedHiring(inputs),
    salesCarryover: statedSales(inputs),
    nolRows: nolCarryoversOf(inputs, true) ?? nolRowsOf(inputs),
  };
  return [...missingOf(stated), ...periodAnswersMissing(inputs)];
}

/*
 * Who files: "To claim any TTA NOL carryover deduction or credit carryover,
 * attach a completed form FTB 3809 to your California tax return"
 * (ca-3809-booklet-2025::sec::how-to-claim-deductions-and-credit-carryovers::b01).
 * The TTA expired at the end of 2012, so a carryover from last year is the
 * only way in (::expired-tta::b01): the form files with a California return
 * and a credit or NOL carryover above 0, also in a year with no TTA business
 * income, which carries them on (QUESTIONS.md). The explicit decision still wins.
 */
export function resolve3809Info(inputs: ResolverInputs): Form3809FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = ttaCarryoverFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} TTA carryover(s) above 0`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3809": resolution }, missingInputs: { "form-3809": [] } };
  }
  const hiring = hiringCarryoverOf(inputs);
  const sales = salesCarryoverOf(inputs);
  const tta: TtaInputs = {
    business: businessOf(inputs),
    apportionment: apportionmentOf(inputs),
    incomeItems: incomeItemsOf(inputs),
    hiringCarryover: hiring?.amount,
    hiringEndsIn2025: hiring?.endsIn2025,
    hiringCreditOriginationYear: hiringOriginOf(inputs),
    salesCarryover: sales?.amount,
    salesEndsIn2025: sales?.endsIn2025,
    nolRows: nolCarryoversOf(inputs),
    worksheetIIItemizedDeductions: amountOf(num(inputs, CA_TTA_KEYS.worksheetIIItemizedDeductions)),
  };
  return {
    mustFile: { "form-3809": resolution },
    missingInputs: { "form-3809": missingOfForm(inputs, tta) },
    tta,
  };
}
