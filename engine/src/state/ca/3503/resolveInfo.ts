import {
  CA_NATURAL_HERITAGE_KEYS,
  getCaNaturalHeritageContributionFacts,
  getCaNaturalHeritagePassThroughFacts,
  getNoncashGiftFacts,
  type CaNaturalHeritageContributionFactValue,
  type CaNaturalHeritageFact,
  type CaNaturalHeritagePassThroughFactValue,
} from "../../../facts/index.js";
import { giftDeduction } from "../../../federal/8283/lines.js";
import { giftTermsOf } from "../../../federal/8283/reductions.js";
import { giftLimitLineOf } from "../../../federal/schedule-a/giftCategories.js";
import { roundDollars } from "../../../money.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { LLC_TAX_KEY, llcTaxesOf, llcTaxMissing } from "../disregardedEntityCredit.js";
import { oldCarryoverMissing, oldCarryoverPartOf } from "../expiredCarryoverPart.js";
import type {
  Form3503FilingInfo,
  NaturalHeritageContribution,
  NaturalHeritagePassThroughRow,
} from "./filingInfo.js";
import { line2 } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3503";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const finite = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

/*
 * The credit the linked gift states must be this form's line 2 for the same
 * property: the federal deduction "is reduced by the amount of the state or
 * local tax credit you receive or expect to receive ... even if you can't
 * claim the state tax credit in the year" (irs-pub-526-2025::sec::deductible-as::b04),
 * so the whole 55% credit, not the part line 7a uses. $1 of difference is
 * rounding (a value with cents; line 2 is 55% of the rounded line 1).
 */
const ROUNDING_TOLERANCE = 1;
const statesLine2 = (stateTaxCredit: number, fairMarketValue: number) =>
  Math.abs(stateTaxCredit - line2(fairMarketValue)) <= ROUNDING_TOLERANCE;

/*
 * The federal deduction of the linked gift: 0 with none; undefined while the
 * gift waits, its credit is not stated, or the credit it states is not line 2
 * (the gift is asked again, so a wrong credit never reaches Schedule CA).
 */
function federalGiftDeductionOf(
  inputs: ResolverInputs,
  giftKey: string | null | undefined,
  fairMarketValue: number | undefined,
): number | undefined {
  if (giftKey === null) return 0;
  if (giftKey === undefined || fairMarketValue === undefined) return undefined;
  const gift = getNoncashGiftFacts(inputs.facts).find((each) => each.factKey === giftKey);
  const credit = gift?.gift.stateTaxCredit;
  if (gift === undefined || credit === undefined) return undefined;
  if (!statesLine2(credit, fairMarketValue)) return undefined;
  return roundDollars(giftDeduction(gift.gift, giftTermsOf(inputs)));
}

/* The worksheet line of the linked gift's deduction; undefined with none. */
function giftLimitLine(inputs: ResolverInputs, giftKey: string | null | undefined) {
  if (typeof giftKey !== "string") return undefined;
  const gift = getNoncashGiftFacts(inputs.facts).find((each) => each.factKey === giftKey);
  return gift === undefined ? undefined : giftLimitLineOf(gift.gift, giftTermsOf(inputs));
}

function contributionOf(
  inputs: ResolverInputs,
  fact: CaNaturalHeritageFact<CaNaturalHeritageContributionFactValue>,
): NaturalHeritageContribution {
  const value = (fact.value ?? {}) as Partial<CaNaturalHeritageContributionFactValue>;
  const giftKey = value.federalGiftFactKey === null ? null : filled(value.federalGiftFactKey);
  const fairMarketValue = finite(value.fairMarketValue);
  return {
    factKey: fact.key,
    donorName: filled(value.donorName),
    propertyType: filled(value.propertyType),
    acceptedDate: filled(value.acceptedDate),
    fairMarketValue,
    projectName: filled(value.projectName),
    wcbId: filled(value.wcbId),
    federalGiftFactKey: giftKey,
    federalGiftDeduction: federalGiftDeductionOf(inputs, giftKey, fairMarketValue),
    federalGiftLimitLine: giftLimitLine(inputs, giftKey),
    throughDisregardedEntity: value.throughDisregardedEntity === true,
  };
}

const contributionComplete = (row: NaturalHeritageContribution) =>
  [
    row.donorName,
    row.propertyType,
    row.acceptedDate,
    row.fairMarketValue,
    row.projectName,
    row.wcbId,
    row.federalGiftFactKey,
  ].every((each) => each !== undefined);

function rowOf(
  fact: CaNaturalHeritageFact<CaNaturalHeritagePassThroughFactValue>,
): NaturalHeritagePassThroughRow {
  const value = (fact.value ?? {}) as Partial<CaNaturalHeritagePassThroughFactValue>;
  return {
    factKey: fact.key,
    entityName: filled(value.entityName),
    entityId: filled(value.entityId),
    credit: finite(value.credit),
    throughDisregardedEntity: value.throughDisregardedEntity === true,
  };
}

const rowComplete = (row: NaturalHeritagePassThroughRow) =>
  row.entityName !== undefined && row.entityId !== undefined && row.credit !== undefined;

/* The pass-through credits above 0, or not stated yet. A stated credit of 0 is no row. */
const passThroughRowsOf = (inputs: ResolverInputs) =>
  getCaNaturalHeritagePassThroughFacts(inputs.facts)
    .map(rowOf)
    .filter((row) => row.credit === undefined || row.credit > 0);

/*
 * The fact keys that put a natural heritage preservation credit on the return:
 * a contribution, a pass-through credit row, or a 2024 carryover above 0.
 * Schedule P (540) counts them as one credit, code 213.
 */
export function naturalHeritageCreditFactKeys(inputs: ResolverInputs): string[] {
  const carryover = (num(inputs, CA_NATURAL_HERITAGE_KEYS.carryover) ?? 0) > 0;
  return [
    ...getCaNaturalHeritageContributionFacts(inputs.facts).map((fact) => fact.key),
    ...passThroughRowsOf(inputs).map((row) => row.factKey),
    ...(carryover ? [CA_NATURAL_HERITAGE_KEYS.carryover] : []),
  ];
}

/*
 * The answers the form waits for: each contribution while an entry is
 * missing, the gift it names while that gift is not recorded or does not
 * state the credit it brings back as line 2 (the federal deduction waits for
 * it; asked once the value is known), each row while an answer inside it is
 * missing, and line 5.
 */
function missingOf(
  contributions: NaturalHeritageContribution[],
  rows: NaturalHeritagePassThroughRow[],
  carryover: number | undefined,
): string[] {
  const gifts = contributions
    .filter((row) => typeof row.federalGiftFactKey === "string")
    .filter((row) => row.fairMarketValue !== undefined && row.federalGiftDeduction === undefined)
    .map((row) => row.federalGiftFactKey as string);
  return [
    ...contributions.filter((row) => !contributionComplete(row)).map((row) => row.factKey),
    ...gifts,
    ...rows.filter((row) => !rowComplete(row)).map((row) => row.factKey),
    ...(carryover === undefined ? [CA_NATURAL_HERITAGE_KEYS.carryover] : []),
  ];
}

/* The part of line 5 from before 2015 and the part a limitation kept (../expiredCarryoverPart.ts). */
const PRE_2015_KEYS = {
  part: CA_NATURAL_HERITAGE_KEYS.carryoverPre2015Part,
  extended: CA_NATURAL_HERITAGE_KEYS.carryoverPre2015Extended,
};

/*
 * Who files: "Use form FTB 3503, Natural Heritage Preservation Credit, to
 * figure the amount of the credit. Also, use this form to claim pass-through
 * credits" (ca-3503-form-2025::sec::a-purpose::b01), and "Attach completed form
 * FTB 3503 to your California tax return" (::c-qualifications::b01); line 5
 * carries last year's credit (::line-5::b01). The form files with a California
 * return that has a contribution, a pass-through credit above 0 (one not stated
 * yet counts, so it is asked) or a carryover above 0. The explicit decision
 * still wins.
 */
export function resolve3503Info(inputs: ResolverInputs): Form3503FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = naturalHeritageCreditFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} natural heritage preservation credit input(s)`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3503": resolution }, missingInputs: { "form-3503": [] } };
  }
  const contributions = getCaNaturalHeritageContributionFacts(inputs.facts).map((fact) =>
    contributionOf(inputs, fact),
  );
  const rows = passThroughRowsOf(inputs);
  const carryover = num(inputs, CA_NATURAL_HERITAGE_KEYS.carryover);
  const hasCarryover = (carryover ?? 0) > 0;
  const carryoverThroughDisregardedEntity =
    hasCarryover &&
    inputs.factByKey.get(CA_NATURAL_HERITAGE_KEYS.carryoverDisregardedEntity) === true;
  const throughLlc =
    carryoverThroughDisregardedEntity ||
    [...contributions, ...rows].some((row) => row.throughDisregardedEntity);
  const llcTaxes = throughLlc ? llcTaxesOf(inputs.factByKey.get(LLC_TAX_KEY)) : undefined;
  const carryoverPre2015 =
    hasCarryover && inputs.factByKey.get(CA_NATURAL_HERITAGE_KEYS.carryoverPre2015) === true;
  const pre2015Answers = carryoverPre2015
    ? oldCarryoverPartOf(inputs.factByKey, PRE_2015_KEYS)
    : undefined;
  return {
    mustFile: { "form-3503": resolution },
    missingInputs: {
      "form-3503": [
        ...missingOf(contributions, rows, carryover),
        ...llcTaxMissing(throughLlc, llcTaxes),
        ...(pre2015Answers ? oldCarryoverMissing(pre2015Answers, PRE_2015_KEYS) : []),
      ],
    },
    naturalHeritage: {
      contributions,
      passThroughRows: rows,
      carryover: carryover === undefined ? undefined : Math.max(0, carryover),
      carryoverThroughDisregardedEntity,
      llcTaxes,
      carryoverPre2015,
      carryoverPre2015Answers: pre2015Answers,
    },
  };
}
