/*
 * Form 8883: one fact per section 338 deemed sale that the taxpayer reports,
 * one target corporation each ("file a separate Form 8883 for each target
 * corporation", irs-8883-inst-2025::sec::elections-for-multiple-targets::b01).
 *
 * The old target and the new target file the form (::who-must-file::b01). An
 * individual files it only as the U.S. shareholder of a foreign target: "If
 * the form is filed by an individual U.S. shareholder for a foreign target,
 * enter the shareholder's social security number" (::line-1b::b01), and a copy
 * goes with the shareholder's Form 5471 for the old or the new foreign target
 * (::when-and-how-to-file::b02). An S corporation target of a section
 * 338(h)(10) election attaches the form to its Form 1120S (::b01), not to a
 * shareholder's return: the shareholder's gain arrives on the Schedule K-1.
 *
 * The taxpayer states the amounts from the stock purchase agreement, the
 * Form 8023 and the target's appraisal. The engine figures line 5d (ADSP or
 * AGUB) and the allocation among the seven asset classes (federal/8883/lines.ts).
 *
 * A fact without `supplemental` is the original statement (Parts I to V), filed
 * for the year of the deemed sale. A fact with it is a supplemental statement
 * (Parts I to IV and VI), filed for a later year in which AGUB or ADSP went up
 * or down (::supplemental-form-8883::b01, ::part-vi::b01).
 */

import type { AssetAcquisitionOtherParty, AssetClassAmounts } from "./assetAcquisition.js";
import { ASSET_CLASSES } from "./assetAcquisition.js";
import { isIsoDate } from "./depreciation.js";

type FactRow = { key: string; value: unknown; category: string };

/* Line 1c: the return reflects the old target's results (the seller's side) or the new target's (the buyer's side). */
export type Section338TargetRole = "old_target" | "new_target";

/* Part III: the target corporation (irs-8883-inst-2025::sec::part-iii::b01). */
export interface Section338Target {
  name: string;
  /* One line: street, city, and state or country. */
  address: string;
  /* Line 3b: "An EIN is not required if a party does not have, and is not otherwise required to have, an EIN" (::line-3b::b01); absent when it has none. */
  ein?: string;
  /* Line 3c, with the political subdivision for a foreign country (::line-3c::b01). */
  stateOrCountry: string;
}

/* Part VI: a later increase or decrease of AGUB or ADSP. */
export interface Section338Supplemental {
  /* Line 10: the tax year(s) and form of the original and earlier statements, "2023 Form 1040". */
  originalReturns: string;
  /* Line 11 column one: the allocation of each class as last reported, Classes VI and VII apart. */
  previouslyReported: AssetClassAmounts;
  /* Line 12: the reason(s) for the increase or decrease. */
  reasons: string;
}

export interface Section338AllocationFactValue {
  /* Line 1c. */
  targetRole: Section338TargetRole;
  /* Slug of the linked foreign_corporation.<slug> fact whose Form 5471 carries this Form 8883 (::when-and-how-to-file::b02); absent when unlinked. */
  foreignCorporationSlug?: string;
  /* Whose SSN goes on line 1b; asked on a joint return. */
  owner?: "taxpayer" | "spouse";
  /* Line 1d: a valid and timely Form 8023 was filed, and its date (YYYY-MM-DD) when it was. */
  form8023Filed?: boolean;
  form8023DateFiled?: string;
  /* Part II: the other party's filer (irs-8883-inst-2025::sec::part-ii::b01). */
  otherParty: AssetAcquisitionOtherParty;
  target: Section338Target;
  /* Line 4a: YYYY-MM-DD, the first date on which the qualified stock purchase occurred. */
  acquisitionDate: string;
  /* Line 4b(i) and (ii): percent of the target's stock, 0 to 100. */
  percentPurchasedInPeriod: number;
  percentPurchasedOnAcquisitionDate: number;
  /* Line 5a: the consideration paid for the recently purchased target stock, without costs (::line-5a::b01). */
  stockPrice: number;
  /* Line 5b: the new target's acquisition costs or the old target's selling costs (::line-5b::b01). */
  acquisitionOrSellingCosts: number;
  /* Line 5c: the target's liabilities at the beginning of the day after the acquisition date, the deemed sale's tax among them (::line-5c::b01). */
  targetLiabilities: number;
  /* The percent of the target's stock, by value on the acquisition date, that the recently purchased stock is: the divisor of the ADSP worksheet line 2 (::line-5d::b02) and of the AGUB gross-up (cfr-26-2025::sec::s1.338-5::c). Above 0, at most 100. */
  recentlyPurchasedPercent: number;
  /* New target only: the percent, by value, of the purchaser's nonrecently purchased target stock (0 when it holds none), and its basis (line-5d::b02), after a gain recognition election when one was made (cfr-26-2025::sec::s1.338-5::d-3-i). */
  nonrecentlyPurchasedPercent?: number;
  nonrecentlyPurchasedBasis?: number;
  /* Line 6: the filer was a member of an affiliated group before the acquisition date. */
  filerInAffiliatedGroup?: boolean;
  /* Line 7: the target was a member of an affiliated group before the acquisition date. */
  targetInAffiliatedGroup?: boolean;
  /* Line 8a; and its box, asked when 8a is no: a CFC at any time during the preceding 5 years. */
  controlledForeignCorporation?: boolean;
  controlledForeignCorporationInPrecedingFiveYears?: boolean;
  /* Line 8b: a foreign corporation with effectively connected income, gain or loss. */
  effectivelyConnectedForeignCorporation?: boolean;
  /* Line 8c: a qualifying foreign target under Regulations section 1.338-2(e)(1)(iii). */
  qualifyingForeignTarget?: boolean;
  /* Line 8d: a corporation electing under section 1504(d) or 953(d). */
  electingUnder1504dOr953d?: boolean;
  /* Line 8e: a DISC. */
  domesticInternationalSalesCorporation?: boolean;
  /* Line 8f: a PFIC; and line 8g, asked when 8f is yes: a pedigreed qualified electing fund. */
  passiveForeignInvestmentCompany?: boolean;
  pedigreedQualifiedElectingFund?: boolean;
  /*
   * Line 9: the aggregate fair market value of each class at the beginning of
   * the day after the acquisition date, gross of debt (::part-v::b01); for
   * Class I, the actual amount. Class VII is the goodwill's appraised value
   * when one is stated. A supplemental statement states the same values: an
   * increase never takes a class above them (::part-vi::b01).
   */
  fairMarketValues: AssetClassAmounts;
  /* Part VI; absent for the original statement. Lines 5a to 5c then hold the amounts as redetermined. */
  supplemental?: Section338Supplemental;
}

export interface Section338AllocationFact {
  key: string;
  value: Section338AllocationFactValue;
}

const SECTION_338_CATEGORY = "other";
const SECTION_338_PREFIX = "section_338.";

export function makeSection338AllocationFactKey(slug: string): string {
  return `${SECTION_338_PREFIX}${slug}`;
}

export function isSection338AllocationFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === SECTION_338_PREFIX && parts[1] !== "";
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const isOptionalAmount = (value: unknown): boolean => value === undefined || isAmount(value);

const isPercent = (value: unknown): value is number => isAmount(value) && value <= 100;

const isText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";

const isOptionalText = (value: unknown): boolean => value === undefined || isText(value);

const isOptionalBoolean = (value: unknown): boolean =>
  value === undefined || typeof value === "boolean";

function isClassAmounts(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const classes: readonly string[] = ASSET_CLASSES;
  return Object.entries(value).every(
    ([name, amount]) => classes.includes(name) && (amount === undefined || isAmount(amount)),
  );
}

function isOtherParty(value: unknown): boolean {
  return (
    isRecord(value) &&
    isText(value.name) &&
    isText(value.identifyingNumber) &&
    isText(value.address) &&
    isText(value.cityStateZip)
  );
}

function isTarget(value: unknown): boolean {
  return (
    isRecord(value) &&
    isText(value.name) &&
    isText(value.address) &&
    isOptionalText(value.ein) &&
    isText(value.stateOrCountry)
  );
}

function isSupplemental(value: unknown): boolean {
  if (value === undefined) return true;
  return (
    isRecord(value) &&
    isText(value.originalReturns) &&
    isClassAmounts(value.previouslyReported) &&
    isText(value.reasons)
  );
}

/* The two stock percentages: the recently purchased part is above 0, and both parts fit in 100. */
function isStockSplit(value: Record<string, unknown>): boolean {
  const recent = value.recentlyPurchasedPercent;
  const nonrecent = value.nonrecentlyPurchasedPercent ?? 0;
  return isPercent(recent) && recent > 0 && isPercent(nonrecent) && recent + nonrecent <= 100;
}

const ANSWER_KEYS = [
  "form8023Filed",
  "filerInAffiliatedGroup",
  "targetInAffiliatedGroup",
  "controlledForeignCorporation",
  "controlledForeignCorporationInPrecedingFiveYears",
  "effectivelyConnectedForeignCorporation",
  "qualifyingForeignTarget",
  "electingUnder1504dOr953d",
  "domesticInternationalSalesCorporation",
  "passiveForeignInvestmentCompany",
  "pedigreedQualifiedElectingFund",
] as const;

function isSection338Allocation(value: unknown): value is Section338AllocationFactValue {
  if (!isRecord(value)) return false;
  return (
    (value.targetRole === "old_target" || value.targetRole === "new_target") &&
    isOptionalText(value.foreignCorporationSlug) &&
    (value.owner === undefined || value.owner === "taxpayer" || value.owner === "spouse") &&
    (value.form8023DateFiled === undefined || isIsoDate(value.form8023DateFiled)) &&
    isOtherParty(value.otherParty) &&
    isTarget(value.target) &&
    isIsoDate(value.acquisitionDate) &&
    isPercent(value.percentPurchasedInPeriod) &&
    isPercent(value.percentPurchasedOnAcquisitionDate) &&
    isAmount(value.stockPrice) &&
    isAmount(value.acquisitionOrSellingCosts) &&
    isAmount(value.targetLiabilities) &&
    isStockSplit(value) &&
    isOptionalAmount(value.nonrecentlyPurchasedBasis) &&
    ANSWER_KEYS.every((key) => isOptionalBoolean(value[key])) &&
    isClassAmounts(value.fairMarketValues) &&
    isSupplemental(value.supplemental)
  );
}

/* Each section 338 fact that is well formed, in the order recorded; a malformed one is listed. */
export function readSection338AllocationFacts(facts: ReadonlyArray<FactRow>): {
  allocations: Section338AllocationFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (row) => row.category === SECTION_338_CATEGORY && isSection338AllocationFactKey(row.key),
  );
  return {
    allocations: rows
      .filter((row) => isSection338Allocation(row.value))
      .map((row) => ({ key: row.key, value: row.value as Section338AllocationFactValue })),
    malformedKeys: rows.filter((row) => !isSection338Allocation(row.value)).map((row) => row.key),
  };
}
