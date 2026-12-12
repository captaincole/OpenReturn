import {
  CA_MEA_KEYS,
  getCaMeaIncomeRows,
  readCaCreditCarryoverPeriodParts,
  type CaMeaBusinessFactValue,
  type CaMeaFactor,
  type CaMeaIncomeRow,
} from "../../../facts/index.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import {
  asksHiringPeriodParts,
  hiringCreditInPeriod,
  LAST_HIRING_YEAR_ENDING_BY_2025,
} from "../zoneCarryoverPeriods.js";
import type { Form3808FilingInfo, MeaBusiness } from "./filingInfo.js";
import {
  apportioned,
  averageApportionment,
  meaBusinessIncome,
  WHOLLY_WITHIN_MEA,
  type Factor,
} from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3808";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
const amount = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const share = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : undefined;

/* The trade or business lines of Section B take Section A line 4 as column (b). */
const TRADE_LINES: ReadonlySet<string> = new Set([
  "schedule_c",
  "schedule_e",
  "schedule_f",
  "other_business",
  "schedule_d",
  "schedule_d1",
]);

/* A Section A factor in FTB 3807's shape: its column (b) is the former MEA's total. */
function factorOf(factor: Partial<CaMeaFactor> | undefined): Factor | undefined {
  const california = amount(factor?.california);
  const mea = amount(factor?.mea);
  return california === undefined || mea === undefined ? undefined : { california, lambra: mea };
}

/* Worksheet I, Section A line 4 from the stated factors; undefined when none is stated. */
function apportionmentOf(value: Partial<CaMeaBusinessFactValue>): number | undefined {
  if (value.whollyWithinMea === true) return WHOLLY_WITHIN_MEA;
  const factors = [factorOf(value.property), factorOf(value.payroll)].filter(
    (factor): factor is Factor => factor !== undefined,
  );
  return factors.length === 0 ? undefined : averageApportionment(factors);
}

function businessOf(inputs: ResolverInputs): MeaBusiness | undefined {
  const raw = inputs.factByKey.get(CA_MEA_KEYS.business) as
    Partial<CaMeaBusinessFactValue> | undefined;
  if (raw === undefined || typeof raw !== "object" || raw === null) return undefined;
  return {
    sicCode: filled(raw.sicCode),
    businessName: filled(raw.businessName),
    businessAddress: filled(raw.businessAddress),
    meaName: filled(raw.meaName),
    operatesBusiness: raw.operatesBusiness === true,
    principalBusinessActivityCode: filled(raw.principalBusinessActivityCode),
    employees: amount(raw.employees),
    grossReceipts: amount(raw.grossReceipts),
    totalAssets: amount(raw.totalAssets),
    apportionment: apportionmentOf(raw),
    throughDisregardedEntity: raw.throughDisregardedEntity === true,
  };
}

/* A row's column (b): its own share, or Section A line 4 for a trade or business line that omits it. */
const percentageOf = (row: CaMeaIncomeRow, apportionment: number | undefined) =>
  TRADE_LINES.has(row.line) ? (share(row.percentage) ?? apportionment) : share(row.percentage);

/*
 * The rows wait on an answer: they are not stated, or a wage, employee
 * business expense or pass-through row has no column (b) share of its own
 * (ca-3808-booklet-2025::sec::part-i-individual-income-and-expense-items::b01,
 * ::part-ii-pass-through-income-or-loss::b02).
 */
const rowsWait = (rows: CaMeaIncomeRow[] | undefined) =>
  rows === undefined ||
  rows.some((row) => !TRADE_LINES.has(row.line) && share(row.percentage) === undefined);

/* Worksheet I, Section B line 14; undefined while the rows, a share or Section A waits. */
function businessIncomeOf(
  rows: CaMeaIncomeRow[] | undefined,
  business: MeaBusiness | undefined,
): number | undefined {
  if (rows === undefined) return undefined;
  const amounts: number[] = [];
  for (const row of rows) {
    const percentage = percentageOf(row, business?.apportionment);
    if (percentage === undefined) return undefined;
    amounts.push(apportioned(row.amount, percentage));
  }
  return meaBusinessIncome(amounts);
}

/* The business fact is complete: the SIC code and items B to D, items E to H for an operator, Section A when a row needs it. */
function businessComplete(business: MeaBusiness, rows: CaMeaIncomeRow[] | undefined) {
  const named = [
    business.sicCode,
    business.businessName,
    business.businessAddress,
    business.meaName,
  ];
  const operator = [
    business.principalBusinessActivityCode,
    business.employees,
    business.grossReceipts,
    business.totalAssets,
  ];
  const needsSectionA =
    business.operatesBusiness ||
    (rows ?? []).some((row) => TRADE_LINES.has(row.line) && share(row.percentage) === undefined);
  return (
    named.every((each) => each !== undefined) &&
    (!business.operatesBusiness || operator.every((each) => each !== undefined)) &&
    (!needsSectionA || business.apportionment !== undefined)
  );
}

const statedHiring = (inputs: ResolverInputs) => {
  const stated = num(inputs, CA_MEA_KEYS.hiringCreditCarryover);
  return stated === undefined ? undefined : Math.max(0, stated);
};
/* "Includes a credit generated before 2016" stands for an earliest year of 2015 or before. */
const earliestYearOf = (inputs: ResolverInputs) =>
  inputs.factByKey.get(CA_MEA_KEYS.carryoverPre2016) === true
    ? LAST_HIRING_YEAR_ENDING_BY_2025
    : LAST_HIRING_YEAR_ENDING_BY_2025 + 1;

/*
 * The hiring credit carryover the form reads: Schedule Z line 6B column (b)
 * leaves out the part the taxpayer states ran out before 2025 (decision ca-1,
 * zoneCarryoverPeriods.ts); undefined while it or its parts wait.
 */
export const meaHiringOf = (inputs: ResolverInputs) =>
  hiringCreditInPeriod(
    statedHiring(inputs),
    earliestYearOf(inputs),
    readCaCreditCarryoverPeriodParts(inputs.factByKey.get(CA_MEA_KEYS.hiringCreditPeriodParts)),
  );

/* Above 0, or not settled yet. */
const carryoverMayBeAboveZero = (inputs: ResolverInputs) =>
  (statedHiring(inputs) ?? 0) > 0 && (meaHiringOf(inputs)?.amount ?? 1) > 0;

/*
 * The fact keys that put an MEA carryover on the return: a hiring credit
 * carryover above 0, or the business stated while the carryover is not
 * stated yet (so it is asked).
 */
export function meaFactKeys(inputs: ResolverInputs): string[] {
  const carryover = num(inputs, CA_MEA_KEYS.hiringCreditCarryover);
  if (carryoverMayBeAboveZero(inputs)) return [CA_MEA_KEYS.hiringCreditCarryover];
  const stated = inputs.factByKey.has(CA_MEA_KEYS.business) && carryover === undefined;
  return stated ? [CA_MEA_KEYS.business] : [];
}

/*
 * Schedule P (540) attaches with "credits that are reported in Part III,
 * Section A1, Section A2, or Section C" (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01),
 * and code 211 offsets tax in Section A2 (::credit-table::b07): a hiring
 * credit carryover above 0 attaches it.
 */
export function meaSectionA2Fallback(inputs: ResolverInputs, files540: boolean) {
  const carryover = carryoverMayBeAboveZero(inputs);
  return {
    rule: `fallback: Form 540 files (${files540}) with an MEA hiring credit carryover (${carryover}) (FTB 3808, Section A2)`,
    value: files540 && carryover,
    triggeredByFactKeys: carryover ? [CA_MEA_KEYS.hiringCreditCarryover] : [],
    triggeredByDecisionKeys: [MUST_FILE_540_KEY],
  };
}

/*
 * Who files: "To claim the MEA hiring credit carryover, attach a completed
 * form FTB 3808 to your California tax return"
 * (ca-3808-booklet-2025::sec::how-to-claim-the-credit-carryover::b01). The
 * form files with a California return that has a hiring credit carryover
 * above 0, or a stated business with the carryover not stated yet. The
 * explicit decision still wins.
 */
export function resolve3808Info(inputs: ResolverInputs): Form3808FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = meaFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} MEA carryover input(s)`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3808": resolution }, missingInputs: { "form-3808": [] } };
  }
  const business = businessOf(inputs);
  const rows = getCaMeaIncomeRows(inputs.facts);
  const hiring = statedHiring(inputs);
  const inPeriod = meaHiringOf(inputs);
  const asksParts = asksHiringPeriodParts(hiring, earliestYearOf(inputs));
  return {
    mustFile: { "form-3808": resolution },
    /* The business while it is missing or not complete, the income rows, and the carryover. */
    missingInputs: {
      "form-3808": [
        ...(business === undefined || !businessComplete(business, rows)
          ? [CA_MEA_KEYS.business]
          : []),
        ...(rowsWait(rows) ? [CA_MEA_KEYS.businessIncome] : []),
        ...(hiring === undefined ? [CA_MEA_KEYS.hiringCreditCarryover] : []),
        ...(asksParts && inPeriod === undefined ? [CA_MEA_KEYS.hiringCreditPeriodParts] : []),
      ],
    },
    meaBusiness: business,
    meaBusinessIncome: businessIncomeOf(rows, business),
    meaHiringCarryover: inPeriod?.amount,
    meaHiringEndsIn2025: inPeriod?.endsIn2025,
  };
}
