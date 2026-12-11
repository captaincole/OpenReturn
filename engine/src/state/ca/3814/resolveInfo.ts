import {
  CA_FRESH_FRUIT_KEYS,
  getCaFreshFruitDonationFacts,
  getCaFreshFruitPassThroughFacts,
  isIsoDate,
  type CaFreshFruitDeductedOn,
  type CaFreshFruitDeductionFactValue,
  type CaFreshFruitDonationFact,
  type CaFreshFruitPassThroughFact,
} from "../../../facts/index.js";
import { atLeast } from "../../../money.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { oldCarryoverMissing, oldCarryoverPartOf } from "../expiredCarryoverPart.js";
import type {
  Form3814FilingInfo,
  FreshFruitDonationRow,
  FreshFruitPassThroughRow,
} from "./filingInfo.js";
import { creditYearOpen, donatedInTaxYear, qualifiedValueOf, TAX_YEAR } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3814";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const DEDUCTED_ON: ReadonlyArray<CaFreshFruitDeductedOn> = [
  "schedule_f",
  "schedule_c",
  "schedule_a",
  "not_deducted",
];

const finite = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

/* Column (e) with its cents, or undefined while a number of the valuation waits. */
function valueOf(raw: Partial<CaFreshFruitDonationFact["value"]>): number | undefined {
  const quantity = finite(raw.quantity);
  const valuation = raw.valuation;
  if (quantity === undefined || valuation === undefined || valuation === null) return undefined;
  const numbers = Object.entries(valuation).filter(([field]) => field !== "method");
  if (numbers.length === 0 || numbers.some(([, value]) => finite(value) === undefined)) {
    return undefined;
  }
  return qualifiedValueOf(quantity, valuation);
}

function donationRowOf(fact: CaFreshFruitDonationFact): FreshFruitDonationRow {
  const raw = fact.value ?? ({} as Partial<CaFreshFruitDonationFact["value"]>);
  const quantity = finite(raw.quantity);
  const unit = filled(raw.unit);
  return {
    factKey: fact.key,
    date: isIsoDate(raw.date) ? raw.date : undefined,
    productType: filled(raw.productType),
    quantity: quantity === undefined || unit === undefined ? undefined : `${quantity} ${unit}`,
    county: filled(raw.county),
    qualifiedValue: valueOf(raw),
  };
}

const donationComplete = (row: FreshFruitDonationRow) =>
  row.date !== undefined &&
  row.productType !== undefined &&
  row.quantity !== undefined &&
  row.county !== undefined &&
  row.qualifiedValue !== undefined;

/*
 * Part I: the donations of 2025, oldest first; a row whose date waits sorts
 * last. A donation made in another year is that year's credit, not this one's.
 */
export function donationRowsOf(inputs: ResolverInputs): FreshFruitDonationRow[] {
  return getCaFreshFruitDonationFacts(inputs.facts)
    .map(donationRowOf)
    .filter((row) => row.date === undefined || donatedInTaxYear(row.date))
    .sort((first, second) => (first.date ?? "9999").localeCompare(second.date ?? "9999"));
}

function passThroughRowOf(fact: CaFreshFruitPassThroughFact): FreshFruitPassThroughRow {
  const raw = fact.value ?? ({} as Partial<CaFreshFruitPassThroughFact["value"]>);
  return {
    factKey: fact.key,
    entityName: filled(raw.entityName),
    entityId: filled(raw.entityId),
    credit: finite(raw.credit),
  };
}

const passThroughComplete = (row: FreshFruitPassThroughRow) =>
  row.entityName !== undefined && row.entityId !== undefined && row.credit !== undefined;

/* The pass-through credits above 0, or not stated yet. A stated credit of 0 is no row. */
const passThroughRowsOf = (inputs: ResolverInputs) =>
  getCaFreshFruitPassThroughFacts(inputs.facts)
    .map(passThroughRowOf)
    .filter((row) => row.credit === undefined || row.credit > 0);

function deductionOf(inputs: ResolverInputs) {
  const raw = inputs.factByKey.get(CA_FRESH_FRUIT_KEYS.deduction) as
    Partial<CaFreshFruitDeductionFactValue> | undefined;
  const value = typeof raw === "object" && raw !== null ? raw : {};
  const deductedCost =
    typeof value.deductedCost === "number" && Number.isFinite(value.deductedCost)
      ? atLeast(0, value.deductedCost)
      : undefined;
  return {
    deductedOn: DEDUCTED_ON.find((each) => each === value.deductedOn),
    deductedCost,
    throughSmllc: value.throughDisregardedSmllc === true,
  };
}

/* A donation that counts: a qualified value above 0, or one not complete yet. */
const counts = (row: FreshFruitDonationRow) =>
  row.qualifiedValue === undefined || row.qualifiedValue > 0;

/*
 * The fact keys that put the credit on the return: a 2025 donation, a
 * pass-through credit row, or a 2024 carryover above 0. Schedule P (540)
 * reads them: a Section A2 credit attaches it.
 */
export function freshFruitCreditFactKeys(inputs: ResolverInputs): string[] {
  if (!creditYearOpen(TAX_YEAR)) return [];
  const carryover = (num(inputs, CA_FRESH_FRUIT_KEYS.carryover) ?? 0) > 0;
  return [
    ...donationRowsOf(inputs)
      .filter(counts)
      .map((row) => row.factKey),
    ...passThroughRowsOf(inputs).map((row) => row.factKey),
    ...(carryover ? [CA_FRESH_FRUIT_KEYS.carryover] : []),
  ];
}

/*
 * Schedule P (540) attaches with "credits that are reported in Part III,
 * Section A1, Section A2, or Section C" (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01),
 * and code 238 offsets tax in Section A2 (::credit-table::b01).
 */
export function freshFruitSectionA2Fallback(inputs: ResolverInputs, files540: boolean) {
  const keys = freshFruitCreditFactKeys(inputs);
  return {
    rule: `fallback: Form 540 files (${files540}) with ${keys.length} new donated fresh fruits or vegetables credit input(s) (FTB 3814, Section A2)`,
    value: files540 && keys.length > 0,
    triggeredByFactKeys: keys,
    triggeredByDecisionKeys: [MUST_FILE_540_KEY],
  };
}

/* The 2017 part of line 4 and the part a limitation kept (../expiredCarryoverPart.ts). */
const KEYS_2017 = {
  part: CA_FRESH_FRUIT_KEYS.carryover2017Part,
  extended: CA_FRESH_FRUIT_KEYS.carryover2017Extended,
};

/*
 * The carryover's age: it includes credit before 2019 (a carryover above 0
 * only), and then whether that credit includes 2017's (undefined while the
 * answer waits).
 */
function carryoverAgeOf(inputs: ResolverInputs, carryover: number | undefined) {
  const pre2019 =
    (carryover ?? 0) > 0 && inputs.factByKey.get(CA_FRESH_FRUIT_KEYS.carryoverPre2019) === true;
  const raw2017 = inputs.factByKey.get(CA_FRESH_FRUIT_KEYS.carryoverIncludes2017);
  const includes2017 = pre2019 && typeof raw2017 === "boolean" ? raw2017 : undefined;
  return { pre2019, includes2017 };
}

/*
 * Who files: "Use form FTB 3814 ... to figure and claim the amount of tax
 * credit allowed for the donation of fresh fruits, vegetables, or other
 * qualified donation items made by a qualified taxpayer to a food bank
 * located in California" (ca-3814-inst-2025::sec::a-purpose::b01); an owner who
 * received the credit on a Schedule K-1 (::line-3::b01); and a taxpayer with a
 * carryover from 2024 (Part II line 4). The form attaches to the California
 * return (the form's heading), so it files with a California return that has
 * one of these above 0 (one not stated yet counts, so it is asked). The
 * explicit decision still wins.
 */
export function resolve3814Info(inputs: ResolverInputs): Form3814FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = freshFruitCreditFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} new donated fresh fruits or vegetables credit input(s) above 0`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  const files = resolution.value === true;
  const donations = donationRowsOf(inputs);
  const rows = passThroughRowsOf(inputs);
  const deduction = deductionOf(inputs);
  const carryover = num(inputs, CA_FRESH_FRUIT_KEYS.carryover);
  const { pre2019, includes2017 } = carryoverAgeOf(inputs, carryover);
  const part2017 =
    includes2017 === true ? oldCarryoverPartOf(inputs.factByKey, KEYS_2017) : undefined;
  const ownDonations = donations.some(counts);
  return {
    mustFile: { "form-3814": resolution },
    /* Each row while an answer inside it is missing; the deduction with own donations; line 4 always; 2017 credit with a carryover before 2019. */
    missingInputs: {
      "form-3814": files
        ? [
            ...donations.filter((row) => !donationComplete(row)).map((row) => row.factKey),
            ...(ownDonations && deduction.deductedOn === undefined
              ? [CA_FRESH_FRUIT_KEYS.deduction]
              : []),
            ...rows.filter((row) => !passThroughComplete(row)).map((row) => row.factKey),
            ...(carryover === undefined ? [CA_FRESH_FRUIT_KEYS.carryover] : []),
            ...(pre2019 && includes2017 === undefined
              ? [CA_FRESH_FRUIT_KEYS.carryoverIncludes2017]
              : []),
            ...(part2017 ? oldCarryoverMissing(part2017, KEYS_2017) : []),
          ]
        : [],
    },
    freshFruitDonations: files ? donations : [],
    freshFruitDeductedOn: files && ownDonations ? deduction.deductedOn : undefined,
    freshFruitDeductedCost: files && ownDonations ? deduction.deductedCost : undefined,
    freshFruitThroughSmllc: files && deduction.throughSmllc,
    freshFruitPassThroughRows: files ? rows : [],
    freshFruitCarryover: files && carryover !== undefined ? atLeast(0, carryover) : undefined,
    freshFruitCarryoverPre2019: files && pre2019,
    freshFruitCarryoverIncludes2017: files ? includes2017 : undefined,
    freshFruitCarryover2017: files ? part2017 : undefined,
  };
}
