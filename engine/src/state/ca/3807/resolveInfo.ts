import {
  CA_CREDIT_LIMITATION_KEYS,
  CA_ENTERPRISE_ZONE_KEYS,
  CA_LAMBRA_KEYS,
  CA_NOL_SUSPENSION_KEYS,
  CA_TTA_KEYS,
  FIRST_LAMBRA_NOL_YEAR,
  getCaLambraIncomeRows,
  getCaLambraNolCarryovers,
  getCaNolCarryoverRows,
  readCaEnterpriseZoneNolCarryovers,
  type CaLambraBusinessFactValue,
  type CaLambraFactor,
  type CaLambraIncomeRow,
  type CaLambraNolCarryover,
  type CaTtaNolCarryoversFactValue,
} from "../../../facts/index.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { LLC_TAX_KEY, llcTaxesOf, llcTaxMissing } from "../disregardedEntityCredit.js";
import {
  answerOf,
  asksPre2008NolPeriod,
  asksSalesCreditPeriod,
  nolRowsInPeriod,
  salesCreditInPeriod,
  type ZoneNolRowShape,
} from "../zoneCarryoverPeriods.js";
import type { Form3807FilingInfo, LambraBusiness, LambraIncomeRow } from "./filingInfo.js";
import {
  apportioned,
  averageApportionment,
  lambraBusinessIncome,
  TAX_YEAR,
  WHOLLY_WITHIN_LAMBRA,
  type Factor,
} from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3807";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const CARRYOVER_KEYS = [
  CA_LAMBRA_KEYS.hiringCreditCarryover,
  CA_LAMBRA_KEYS.salesUseTaxCreditCarryover,
] as const;

const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
const amount = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const originationYearOf = (value: unknown) =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  Number.isInteger(value) &&
  value > 0 &&
  value < TAX_YEAR
    ? value
    : undefined;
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

function factorOf(factor: Partial<CaLambraFactor> | undefined): Factor | undefined {
  const california = amount(factor?.california);
  const lambra = amount(factor?.lambra);
  return california === undefined || lambra === undefined ? undefined : { california, lambra };
}

/* Worksheet I, Section A line 4 from the stated factors; undefined when none is stated. */
function apportionmentOf(value: Partial<CaLambraBusinessFactValue>): number | undefined {
  if (value.whollyWithinLambra === true) return WHOLLY_WITHIN_LAMBRA;
  const factors = [factorOf(value.property), factorOf(value.payroll)].filter(
    (factor): factor is Factor => factor !== undefined,
  );
  return factors.length === 0 ? undefined : averageApportionment(factors);
}

function businessOf(inputs: ResolverInputs): LambraBusiness | undefined {
  const raw = inputs.factByKey.get(CA_LAMBRA_KEYS.business) as
    Partial<CaLambraBusinessFactValue> | undefined;
  if (raw === undefined || typeof raw !== "object" || raw === null) return undefined;
  return {
    businessName: filled(raw.businessName),
    businessAddress: filled(raw.businessAddress),
    lambraName: filled(raw.lambraName),
    operatesBusiness: raw.operatesBusiness === true,
    principalBusinessActivityCode: filled(raw.principalBusinessActivityCode),
    employees: amount(raw.employees),
    grossReceipts: amount(raw.grossReceipts),
    totalAssets: amount(raw.totalAssets),
    apportionment: apportionmentOf(raw),
    throughDisregardedEntity: raw.throughDisregardedEntity === true,
  };
}

const isLambraBusinessKey = (key: string) =>
  key === CA_LAMBRA_KEYS.business || key.startsWith(`${CA_LAMBRA_KEYS.business}.`);

/* True when multiple ca_lambra.business facts exist (duplicate or keyed) or any flags multipleBusinesses. */
function hasMultipleBusinesses(inputs: ResolverInputs): boolean {
  const businessFacts = inputs.facts.filter((fact) => isLambraBusinessKey(fact.key));
  return (
    businessFacts.length > 1 ||
    businessFacts.some(
      (fact) =>
        typeof fact.value === "object" &&
        fact.value !== null &&
        (fact.value as Partial<CaLambraBusinessFactValue>).multipleBusinesses === true,
    )
  );
}

/*
 * Loss years of positive FTB 3805V, FTB 3805Z, or FTB 3809 NOL carryovers on
 * the return, read through facts/index.ts helpers to avoid form-to-form import
 * cycles (R&TC § 17276.7(d), 3807-F16).
 */
function otherCaliforniaNolYears(inputs: ResolverInputs): number[] {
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
    if (ttaRaw && Array.isArray(ttaRaw.rows)) {
      for (const row of ttaRaw.rows) {
        if (
          typeof row?.lossYear === "number" &&
          typeof row?.carryover === "number" &&
          row.carryover > 0
        ) {
          years.add(row.lossYear);
        }
      }
    }
  }
  return [...years];
}

/* A row's column (b): its own share, or Section A line 4 for a trade or business line. */
function rowOf(row: CaLambraIncomeRow, apportionment: number | undefined) {
  const percentage = TRADE_LINES.has(row.line) ? apportionment : share(row.percentage);
  return percentage === undefined ? undefined : { line: row.line, amount: row.amount, percentage };
}

/*
 * The rows wait on an answer: they are not stated, or a wage, employee
 * business expense or pass-through row has no column (b) share of its own
 * (::part-i-individual-income-and-expense-items::b01, ::part-ii-pass-through-income-or-loss::b02).
 */
const rowsWait = (rows: CaLambraIncomeRow[] | undefined) =>
  rows === undefined ||
  rows.some((row) => !TRADE_LINES.has(row.line) && share(row.percentage) === undefined);

/* Worksheet I, Section B line 14; undefined while the rows, a share or Section A waits. */
function businessIncomeOf(
  rows: CaLambraIncomeRow[] | undefined,
  business: LambraBusiness | undefined,
): number | undefined {
  if (rows === undefined) return undefined;
  const settled = rows.map((row) => rowOf(row, business?.apportionment));
  if (settled.some((row) => row === undefined)) return undefined;
  return lambraBusinessIncome(
    (settled as LambraIncomeRow[]).map((row) => apportioned(row.amount, row.percentage)),
  );
}

/* The business fact is complete: items B to D, items E to H for an operator, Section A when a row needs it. */
function businessComplete(business: LambraBusiness, rows: CaLambraIncomeRow[] | undefined) {
  const named = [business.businessName, business.businessAddress, business.lambraName];
  const operator = [
    business.principalBusinessActivityCode,
    business.employees,
    business.grossReceipts,
    business.totalAssets,
  ];
  const needsSectionA =
    business.operatesBusiness || (rows ?? []).some((row) => TRADE_LINES.has(row.line));
  return (
    named.every((each) => each !== undefined) &&
    (!business.operatesBusiness || operator.every((each) => each !== undefined)) &&
    (!needsSectionA || business.apportionment !== undefined)
  );
}

const NOL_ROW: ZoneNolRowShape<CaLambraNolCarryover> = {
  year: (row) => row.yearOfLoss,
  amount: (row) => row.carryover,
  firstYear: FIRST_LAMBRA_NOL_YEAR,
};

/* The answers on the periods of the sales or use tax credit and the losses from before 2008. */
const salesPeriodExtended = (inputs: ResolverInputs) =>
  answerOf(inputs.factByKey.get(CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn));
const nolPeriodExtended = (inputs: ResolverInputs) =>
  answerOf(inputs.factByKey.get(CA_NOL_SUSPENSION_KEYS.deniedOnEarlierReturn));

const statedSalesUse = (inputs: ResolverInputs) => {
  const stated = num(inputs, CA_LAMBRA_KEYS.salesUseTaxCreditCarryover);
  return stated === undefined ? undefined : Math.max(0, stated);
};

/*
 * DECISION (2026-12-10, by the author, 3807-1): a sales or use tax credit
 * carryover, or a LAMBRA NOL from before 2008, whose period has run out is 0
 * on Schedule Z line 9B column (b) and is left out of Worksheet II column
 * (b), not copied from last year's form.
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
 * and the "no" answers stay in the facts (zoneCarryoverPeriods.ts).
 *
 * The carryovers the form reads; undefined while an amount or an answer waits.
 */
const salesUseCarryoverOf = (inputs: ResolverInputs) =>
  salesCreditInPeriod(statedSalesUse(inputs), salesPeriodExtended(inputs));
const nolCarryoversOf = (inputs: ResolverInputs) =>
  nolRowsInPeriod(getCaLambraNolCarryovers(inputs.facts), NOL_ROW, nolPeriodExtended(inputs));

/* The period answers asked and not stated: each only with an old carryover above 0. */
function periodAnswersMissing(inputs: ResolverInputs): string[] {
  const asksSales = asksSalesCreditPeriod(statedSalesUse(inputs));
  const asksNol = asksPre2008NolPeriod(getCaLambraNolCarryovers(inputs.facts), NOL_ROW);
  return [
    ...(asksSales && salesPeriodExtended(inputs) === undefined
      ? [CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn]
      : []),
    ...(asksNol && nolPeriodExtended(inputs) === undefined
      ? [CA_NOL_SUSPENSION_KEYS.deniedOnEarlierReturn]
      : []),
  ];
}

/*
 * The credit carryover keys above 0 that are still within their period; an
 * answer not stated yet keeps the carryover, so the form files and asks it.
 */
function creditKeysInPeriod(inputs: ResolverInputs): string[] {
  const hiring = (num(inputs, CA_LAMBRA_KEYS.hiringCreditCarryover) ?? 0) > 0;
  const salesUse = salesCreditInPeriod(statedSalesUse(inputs), salesPeriodExtended(inputs) ?? true);
  return [
    ...(hiring ? [CA_LAMBRA_KEYS.hiringCreditCarryover] : []),
    ...((salesUse ?? 0) > 0 ? [CA_LAMBRA_KEYS.salesUseTaxCreditCarryover] : []),
  ];
}

/*
 * The fact keys that put a LAMBRA carryover on the return: a hiring or sales
 * or use tax credit carryover above 0, an NOL carryover above 0, or the
 * business stated while a carryover is not stated yet (so it is asked).
 */
export function lambraFactKeys(inputs: ResolverInputs): string[] {
  const credits = creditKeysInPeriod(inputs);
  const nols = getCaLambraNolCarryovers(inputs.facts);
  const inPeriod = nolRowsInPeriod(nols, NOL_ROW, nolPeriodExtended(inputs) ?? true);
  const nol = (inPeriod ?? []).some((row) => row.carryover > 0)
    ? [CA_LAMBRA_KEYS.nolCarryovers]
    : [];
  const unstated =
    CARRYOVER_KEYS.some((key) => num(inputs, key) === undefined) || nols === undefined;
  const businessKeys = inputs.facts
    .filter((fact) => isLambraBusinessKey(fact.key))
    .map((fact) => fact.key);
  const business =
    businessKeys.length > 1 || (businessKeys.length > 0 && unstated) ? businessKeys : [];
  return [...credits, ...nol, ...business];
}

/*
 * Schedule P (540) attaches with "credits that are reported in Part III,
 * Section A1, Section A2, or Section C" (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01),
 * and code 198 offsets tax in Section A2 (::credit-table::b06): a hiring or
 * sales or use tax credit carryover above 0 attaches it.
 */
export function lambraSectionA2Fallback(inputs: ResolverInputs, files540: boolean) {
  const credits = creditKeysInPeriod(inputs);
  return {
    rule: `fallback: Form 540 files (${files540}) with ${credits.length} LAMBRA credit carryover(s) (FTB 3807, Section A2)`,
    value: files540 && credits.length > 0,
    triggeredByFactKeys: credits,
    triggeredByDecisionKeys: [MUST_FILE_540_KEY],
  };
}

/*
 * Who files: "To claim any LAMBRA NOL carryover deduction or credit carryover,
 * attach a completed form FTB 3807 to your California tax return"
 * (ca-3807-booklet-2025::sec::how-to-claim-deductions-and-credit-carryovers::b01),
 * and "file form FTB 3807 for each year in which a LAMBRA NOL deduction is
 * being taken" (::part-iii-net-operating-loss-nol-carryover-and-deduction::b06).
 * The form files with a California return that has a carryover above 0, or a
 * stated business with a carryover not stated yet. The explicit decision
 * still wins.
 */
export function resolve3807Info(inputs: ResolverInputs): Form3807FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = lambraFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} LAMBRA carryover input(s)`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  const files = resolution.value === true;
  if (!files) return { mustFile: { "form-3807": resolution }, missingInputs: { "form-3807": [] } };
  const business = businessOf(inputs);
  const rows = getCaLambraIncomeRows(inputs.facts);
  const nols = getCaLambraNolCarryovers(inputs.facts);
  const hiring = num(inputs, CA_LAMBRA_KEYS.hiringCreditCarryover);
  const lambraHiringCarryover = hiring === undefined ? undefined : Math.max(0, hiring);
  const hasHiringCarryover = lambraHiringCarryover !== undefined && lambraHiringCarryover > 0;
  const lambraHiringCreditOriginationYear = hasHiringCarryover
    ? originationYearOf(num(inputs, CA_LAMBRA_KEYS.hiringCreditOriginationYear))
    : undefined;
  const lambraSalesUseCarryover = salesUseCarryoverOf(inputs);
  // The credit carryovers of a business that is a disregarded LLC: R&TC 17039(g)(2) (figures.ts, lambraCreditCap).
  const throughLlc =
    business?.throughDisregardedEntity === true &&
    (lambraHiringCarryover ?? 0) + (lambraSalesUseCarryover ?? 0) > 0;
  const lambraLlcTaxes = throughLlc ? llcTaxesOf(inputs.factByKey.get(LLC_TAX_KEY)) : undefined;
  return {
    mustFile: { "form-3807": resolution },
    /* The business while it is missing or not complete, the income rows, and each carryover. */
    missingInputs: {
      "form-3807": [
        ...(business === undefined || !businessComplete(business, rows)
          ? [CA_LAMBRA_KEYS.business]
          : []),
        ...(rowsWait(rows) ? [CA_LAMBRA_KEYS.businessIncome] : []),
        ...CARRYOVER_KEYS.filter((key) => num(inputs, key) === undefined),
        ...(hasHiringCarryover && lambraHiringCreditOriginationYear === undefined
          ? [CA_LAMBRA_KEYS.hiringCreditOriginationYear]
          : []),
        ...(nols === undefined ? [CA_LAMBRA_KEYS.nolCarryovers] : []),
        ...periodAnswersMissing(inputs),
        ...llcTaxMissing(throughLlc, lambraLlcTaxes),
      ],
    },
    lambraBusiness: business,
    lambraMultipleBusinesses: hasMultipleBusinesses(inputs),
    lambraBusinessIncome: businessIncomeOf(rows, business),
    lambraHiringCarryover,
    lambraHiringCreditOriginationYear,
    lambraSalesUseCarryover,
    lambraNolCarryovers: nolCarryoversOf(inputs),
    lambraOtherNolYears: otherCaliforniaNolYears(inputs),
    lambraLlcTaxes,
  };
}
