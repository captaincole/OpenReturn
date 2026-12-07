/*
 * Form 926: the property a U.S. transferor gives to one foreign corporation in
 * the year, in an exchange that section 6038B(a)(1)(A), 367(d) or 367(e)
 * describes (irs-926-inst-2025::sec::who-must-file::b01). One fact per
 * transferee corporation: Part II names one corporation, and Part III holds
 * every property given to it, each row with its own date
 * (irs-926-inst-2025::sec::part-iii-information::b01).
 *
 * Every answer is stated: no official document holds them. "All amounts must
 * be stated in U.S. dollars" (irs-926-inst-2025::sec::specific-instructions::b01),
 * so each amount here is in dollars, as valued on the date of the transfer.
 * The engine figures the gain on property whose gain section 367(a)(1)
 * requires to be recognized, the totals and the questions that follow from
 * the rows (federal/926/lines.ts). The corporation's identity is this fact's
 * own: no Form 5471 fact is shared yet (federal/926/QUESTIONS.md, "Links to join").
 */

import { isIsoDate } from "./depreciation.js";

type FactRow = { key: string; value: unknown; category: string };

/* Whose transfer it is. "Spouses may file Form 926 jointly, but only if they file a joint income tax return" (special-rules::b01). */
export type ForeignCorporationTransferOwner = "taxpayer" | "spouse" | "joint";

/* Part II, lines 4 to 9, and the answer line 1 needs. */
export interface TransfereeCorporation {
  /* Line 4. */
  name: string;
  /* Line 5a, "if any": an EIN. */
  identifyingNumber?: string;
  /* Line 5b: required only when line 5a is empty (part-ii-transferee::b01). Letters and digits, at most 50. */
  referenceIdNumber?: string;
  /* Line 6: "city, province or state, and country", the country not abbreviated (line-6-address-enter-the::b01). */
  address: string;
  /* Line 7: the two-letter IRS country code (line-7::b01). */
  countryCode: string;
  /* Line 8: the entity classification under the country's own law (line-8::b01). */
  foreignLawCharacterization: string;
  /* Line 9: a controlled foreign corporation (section 957(a)) immediately after the transfer (line-9::b01). */
  controlledForeignCorporation: boolean;
  /*
   * Line 1: a domestic corporation is a U.S. shareholder of the transferee, so
   * it is a "specified 10%-owned foreign corporation" (section 245A(b)(1), line-1::b01).
   */
  domesticCorporationIsUsShareholder: boolean;
}

/* Line 3: the transferor is a partner of a partnership that was the actual transferor (line-3::b01). */
export interface TransferringPartnership {
  name: string;
  ein: string;
  /* Line 3b. */
  partnerPickedUpProRataGain: boolean;
  /* Line 3c. */
  disposingEntireInterest: boolean;
  /* Line 3d (line-3d::b01). */
  disposingTradedLimitedPartnershipInterest: boolean;
}

/* Section A: cash. */
export interface TransferredCash {
  /* Column (a), YYYY-MM-DD. */
  transferDate: string;
  /* Column (c). */
  amount: number;
  /*
   * The cash the transferor gave this corporation in the 12 months that end on
   * this date, this amount included (special-rules::b01, "Transfers of cash").
   * Absent: this amount alone.
   */
  twelveMonthTotal?: number;
}

/* The Section B kinds a person names; a built-in loss is figured from the amounts. */
export type TransferredPropertyKind = "stock_or_securities" | "inventory" | "other";

/* One Section B property. */
export interface TransferredProperty {
  kind: TransferredPropertyKind;
  /* Column (a), YYYY-MM-DD: "the first date on which title to, possession of, or rights to the use of the property passed" (section-b::b02). */
  transferDate: string;
  /* Column (b). For stock, "the class or type and the name of the issuing corporation" (section-b::b01). */
  description: string;
  /* Column (c), on the date of the transfer. */
  fairMarketValue: number;
  /* Column (d): the adjusted basis on the date of the transfer (section-b::b03). */
  basis: number;
  /*
   * Stock and securities only, column (e): the gain recognized. A gain
   * recognition agreement or the rules of Regulations section 1.367(a)-3 can
   * defer it, so the amounts alone do not settle it. Required for stock with a gain.
   */
  gainRecognized?: number;
  /* Stock under a gain recognition agreement: "a general description of the corporation issuing the stock" (line-11-2::b01). */
  issuerDescription?: string;
}

/* One Section C intangible, property described in section 367(d)(4). */
export interface TransferredIntangible {
  /* Column (a), YYYY-MM-DD. */
  transferDate: string;
  /* Column (b): each identified intangible on its own (section-c::b02). */
  description: string;
  /* Column (c), in years. Absent with indefiniteUsefulLife. */
  usefulLifeYears?: number;
  /* Column (c): "If the useful life of intangible property is indefinite, enter 'indefinite'" (section-c::b02). */
  indefiniteUsefulLife?: boolean;
  /* Column (d). */
  armsLengthPrice: number;
  /* Column (e). */
  basis: number;
  /* Column (f): the amount included in income under section 367(d) on the 2025 return; 0 when none (section-c::b04, b05). */
  incomeInclusion: number;
  /* Supplemental, column (d): "how you determined the arm's length price" (line-11-2::b03). */
  armsLengthPriceExplanation: string;
  /* Supplemental, column (f), required when column (f) is above 0 (line-11-2::b03). */
  incomeInclusionExplanation?: string;
}

/* Lines 14c and 14d: the 20-year inclusion period of Regulations section 1.367(d)-1(c)(3)(ii). */
export interface TwentyYearInclusion {
  /* Line 14c. */
  chosen: boolean;
  /* Line 14d, when chosen. */
  incomeBeyondTwentyYears?: number;
  /* Supplemental, line 14c: the property and how the deemed payment rate was figured (line-14c-2::b01). */
  rateExplanation?: string;
  /* Supplemental, line 14d: how the income beyond 20 years was estimated (line-14d::b01). */
  estimateExplanation?: string;
}

export interface ForeignCorporationTransferFactValue {
  /* Absent: the taxpayer. */
  owner?: ForeignCorporationTransferOwner;
  transferee: TransfereeCorporation;
  /* Absent: the transferor is not such a partner (lines 3a to 3d stay blank). */
  partnership?: TransferringPartnership;
  cash?: TransferredCash;
  property?: TransferredProperty[];
  intangibles?: TransferredIntangible[];
  /* Line 12a: assets of a foreign branch, or of a foreign disregarded entity, were transferred (line-12a::b01). */
  foreignBranchAssetsTransferred?: boolean;
  /* Lines 14c and 14d: asked when an intangible's life is over 20 years or indefinite. */
  twentyYearInclusion?: TwentyYearInclusion;
  /* Line 15: a platform contribution under Regulations section 1.482-7(c)(1). Asked with an intangible. */
  platformContribution?: boolean;
  /* Line 16, percentages 0 to 100: the transferor's interest in the transferee before and after. */
  interestBeforePercent: number;
  interestAfterPercent: number;
  /* Line 17: "section 351", "section 354" and the like (line-17::b01). */
  nonrecognitionTransaction: string;
  /* Line 18a: gain recognition under section 904(f)(3) (line-18a::b01). */
  gainUnderSection904f3: boolean;
  /* Line 18b: gain recognition under section 904(f)(5)(F) (line-18b::b01). */
  gainUnderSection904f5F: boolean;
  /* Line 18d: exchange gain under section 987 (line-18d::b01). */
  exchangeGainUnderSection987: boolean;
  /* Line 19: a deemed transfer from a change in entity classification (line-19::b01). */
  entityClassificationChange: boolean;
  /* Supplemental: "a general description of the transfer and any wider transaction" (supplemental-part-iii::b01). */
  transferDescription: string;
  /* Supplemental: the consideration received, its fair market value, and for stock its class and amount (supplemental-part-iii::b01). */
  considerationDescription: string;
  /*
   * Exception 1 (exceptions-to-filing::b01; 26 CFR 1.6038B-1(b)(1)(i)): stock
   * exchanged under section 354 or 356 in a section 368(a)(1)(E)
   * recapitalization or a non-indirect section 368(a)(1)(C), (D), or (F) asset
   * reorganization.
   */
  section354Or356ReorganizationException?: boolean;
  /*
   * Exception 3a/3b (exceptions-to-filing::b02, b03; 26 CFR 1.6038B-1(b)(2)(i)(A)(2),
   * (B)(3)): taxable transfer of stock or securities whose income is properly
   * reported on the transferor's timely filed (including extensions) federal
   * income tax return.
   */
  taxableStockTransferProperlyReported?: boolean;
  /*
   * Exception 3 (exceptions-to-filing::b03; 26 CFR 1.6038B-1(b)(2)(i)(A)(3),
   * (B)(4)): transfer considered to be to a foreign corporation solely by reason
   * of Regulations section 1.83-6(d)(1) (excepted when stock FMV <= $100,000).
   */
  section83DeemedTransfer?: boolean;
}

export interface ForeignCorporationTransferFact {
  key: string;
  owner: ForeignCorporationTransferOwner;
  /* The answers as recorded; an answer of the wrong type is left out. */
  value: ForeignCorporationTransferAnswers;
}

/* The answers that hold their own answers, each read part by part. */
type ShapedAnswers =
  "transferee" | "partnership" | "cash" | "property" | "intangibles" | "twentyYearInclusion";

/* A recorded fact, each answer kept only when it has the right type. */
export interface ForeignCorporationTransferAnswers extends Partial<
  Omit<ForeignCorporationTransferFactValue, ShapedAnswers>
> {
  transferee: Partial<TransfereeCorporation>;
  partnership?: Partial<TransferringPartnership>;
  cash?: Partial<TransferredCash>;
  property?: Array<Partial<TransferredProperty>>;
  intangibles?: Array<Partial<TransferredIntangible>>;
  twentyYearInclusion?: Partial<TwentyYearInclusion>;
}

const TRANSFER_CATEGORY = "foreign";
const TRANSFER_PREFIX = "foreign_corporation_transfer.";

export function makeForeignCorporationTransferFactKey(transfereeSlug: string): string {
  return `${TRANSFER_PREFIX}${transfereeSlug}`;
}

export function isForeignCorporationTransferFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === TRANSFER_PREFIX && parts[1] !== "";
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

const amountOf = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

const flagOf = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;

const dateOf = (value: unknown): string | undefined => (isIsoDate(value) ? value : undefined);

const recordOf = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

const listOf = (value: unknown): Record<string, unknown>[] | undefined =>
  Array.isArray(value) ? value.map(recordOf) : undefined;

function ownerOf(value: unknown): ForeignCorporationTransferOwner | undefined {
  if (value === "spouse" || value === "joint") return value;
  return value === "taxpayer" ? "taxpayer" : undefined;
}

function kindOf(value: unknown): TransferredPropertyKind | undefined {
  if (value === "stock_or_securities" || value === "inventory") return value;
  return value === "other" ? "other" : undefined;
}

function transfereeOf(row: Record<string, unknown>): Partial<TransfereeCorporation> {
  return {
    name: textOf(row.name),
    identifyingNumber: textOf(row.identifyingNumber),
    referenceIdNumber: textOf(row.referenceIdNumber),
    address: textOf(row.address),
    countryCode: textOf(row.countryCode),
    foreignLawCharacterization: textOf(row.foreignLawCharacterization),
    controlledForeignCorporation: flagOf(row.controlledForeignCorporation),
    domesticCorporationIsUsShareholder: flagOf(row.domesticCorporationIsUsShareholder),
  };
}

function partnershipOf(row: Record<string, unknown>): Partial<TransferringPartnership> {
  return {
    name: textOf(row.name),
    ein: textOf(row.ein),
    partnerPickedUpProRataGain: flagOf(row.partnerPickedUpProRataGain),
    disposingEntireInterest: flagOf(row.disposingEntireInterest),
    disposingTradedLimitedPartnershipInterest: flagOf(
      row.disposingTradedLimitedPartnershipInterest,
    ),
  };
}

function cashOf(row: Record<string, unknown>): Partial<TransferredCash> {
  return {
    transferDate: dateOf(row.transferDate),
    amount: amountOf(row.amount),
    twelveMonthTotal: amountOf(row.twelveMonthTotal),
  };
}

function propertyOf(row: Record<string, unknown>): Partial<TransferredProperty> {
  return {
    kind: kindOf(row.kind),
    transferDate: dateOf(row.transferDate),
    description: textOf(row.description),
    fairMarketValue: amountOf(row.fairMarketValue),
    basis: amountOf(row.basis),
    gainRecognized: amountOf(row.gainRecognized),
    issuerDescription: textOf(row.issuerDescription),
  };
}

function intangibleOf(row: Record<string, unknown>): Partial<TransferredIntangible> {
  return {
    transferDate: dateOf(row.transferDate),
    description: textOf(row.description),
    usefulLifeYears: amountOf(row.usefulLifeYears),
    indefiniteUsefulLife: flagOf(row.indefiniteUsefulLife),
    armsLengthPrice: amountOf(row.armsLengthPrice),
    basis: amountOf(row.basis),
    incomeInclusion: amountOf(row.incomeInclusion),
    armsLengthPriceExplanation: textOf(row.armsLengthPriceExplanation),
    incomeInclusionExplanation: textOf(row.incomeInclusionExplanation),
  };
}

function twentyYearInclusionOf(row: Record<string, unknown>): Partial<TwentyYearInclusion> {
  return {
    chosen: flagOf(row.chosen),
    incomeBeyondTwentyYears: amountOf(row.incomeBeyondTwentyYears),
    rateExplanation: textOf(row.rateExplanation),
    estimateExplanation: textOf(row.estimateExplanation),
  };
}

const optional = <T>(value: unknown, read: (row: Record<string, unknown>) => T): T | undefined =>
  isRecord(value) ? read(value) : undefined;

/* The recorded answers, each kept only when it has the right type. */
export function readForeignCorporationTransfer(value: unknown): ForeignCorporationTransferAnswers {
  const row = recordOf(value);
  return {
    owner: ownerOf(row.owner),
    transferee: transfereeOf(recordOf(row.transferee)),
    partnership: optional(row.partnership, partnershipOf),
    cash: optional(row.cash, cashOf),
    property: listOf(row.property)?.map(propertyOf),
    intangibles: listOf(row.intangibles)?.map(intangibleOf),
    foreignBranchAssetsTransferred: flagOf(row.foreignBranchAssetsTransferred),
    twentyYearInclusion: optional(row.twentyYearInclusion, twentyYearInclusionOf),
    platformContribution: flagOf(row.platformContribution),
    interestBeforePercent: amountOf(row.interestBeforePercent),
    interestAfterPercent: amountOf(row.interestAfterPercent),
    nonrecognitionTransaction: textOf(row.nonrecognitionTransaction),
    gainUnderSection904f3: flagOf(row.gainUnderSection904f3),
    gainUnderSection904f5F: flagOf(row.gainUnderSection904f5F),
    exchangeGainUnderSection987: flagOf(row.exchangeGainUnderSection987),
    entityClassificationChange: flagOf(row.entityClassificationChange),
    transferDescription: textOf(row.transferDescription),
    considerationDescription: textOf(row.considerationDescription),
    section354Or356ReorganizationException: flagOf(row.section354Or356ReorganizationException),
    taxableStockTransferProperlyReported: flagOf(row.taxableStockTransferProperlyReported),
    section83DeemedTransfer: flagOf(row.section83DeemedTransfer),
  };
}

/* Every transfer fact, in the order recorded: the order of the Forms 926. */
export function getForeignCorporationTransferFacts(
  facts: ReadonlyArray<FactRow>,
): ForeignCorporationTransferFact[] {
  return facts
    .filter(
      (row) => row.category === TRANSFER_CATEGORY && isForeignCorporationTransferFactKey(row.key),
    )
    .map((row) => {
      const value = readForeignCorporationTransfer(row.value);
      return { key: row.key, owner: value.owner ?? "taxpayer", value };
    });
}
