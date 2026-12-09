/*
 * Schedule O (Form 8865): the property a U.S. person contributed to one
 * foreign partnership in exchange for an interest (a section 721 transfer),
 * and the partnership's dispositions of property the person contributed
 * earlier (irs-8865-inst-2025::sec::part-i-4::b01, part-ii-3::b02). "Category 3
 * filers must complete Schedule O" (schedule-o-form-8865-transfer-of::b01).
 *
 * One fact per partnership, category foreign, key
 * foreign_partnership.<slug>.schedule_o: the slug of the partnership's own fact
 * (foreignPartnership.ts), which holds the partnership's identity, the filer's
 * category, and line 1a (item H6) and line 1b (the gain deferral answers). This
 * fact never restates them. No official document holds these answers, so they
 * are stated.
 *
 * Part I amounts are the transferor's own figures in U.S. dollars: "All amounts
 * must be stated in U.S. dollars" (specific-instructions::b01), and the basis is
 * the transferor's adjusted basis under sections 1011 to 1016 (part-i-4::b02).
 * Part II amounts are the partnership's, in its functional currency (G8a), as
 * every partnership amount is; the schedule translates them. A gain the filer
 * recognizes on a transfer is also reported where a sale is reported (Form
 * 4797, Form 8949) from that form's own fact: this fact is not a second source.
 */

import { isIsoDate } from "./depreciation.js";
import { makeForeignPartnershipPartKey } from "./foreignPartnership.js";
import type { ForeignIncomeCategory } from "./foreignTax.js";

const FOREIGN_INCOME_CATEGORIES: readonly ForeignIncomeCategory[] = [
  "section_951a",
  "foreign_branch",
  "passive",
  "general",
  "section_901j",
  "treaty_resourced",
  "lump_sum",
];

type FactRow = { key: string; value: unknown; category: string };

/* The kinds of property of Part I, as the form prints them (irs-8865-scho-face-2025::sec::face-part-i::b01). */
export const SCHEDULE_O_PROPERTY_KINDS = [
  "cash",
  "stock_and_securities",
  "inventory",
  "tangible_business_property",
  "intangible_197f9",
  "intangible_other",
  "other",
] as const;
export type ScheduleOPropertyKind = (typeof SCHEDULE_O_PROPERTY_KINDS)[number];

/* Column (f): "traditional, traditional with curative allocations, or remedial" (part-i-4::b02). */
export const SECTION_704C_METHODS = ["traditional", "traditional_curative", "remedial"] as const;
export type Section704cMethod = (typeof SECTION_704C_METHODS)[number];

/* One property contributed in the filer's tax year. */
export interface PartnershipScheduleOTransfer {
  kind: ScheduleOPropertyKind;
  /* Column (a), YYYY-MM-DD: for a series of transactions, the date the transfer was completed. */
  transferDate: string;
  /* Column (b): a short name. Not asked for cash. */
  description?: string;
  /* "Provide a general description of each item of property in the Supplemental Information" (part-i-4::b01): asked for appreciated or intangible property. */
  generalDescription?: string;
  /* Column (c), in U.S. dollars, on the date of the transfer. */
  fairMarketValue: number;
  /* Column (d), in U.S. dollars: the adjusted basis on the date of the transfer. Not asked for cash. */
  basis?: number;
  /* Column (e): the recovery period of depreciable property, as text ("7 years"); absent for property that is not depreciated. */
  recoveryPeriod?: string;
  /* Column (f): asked for appreciated property (fair market value above the basis). */
  section704cMethod?: Section704cMethod;
  /* Section 721(c) property (Regulations section 1.721(c)-1(b)(15)): asked for appreciated property when line 1a is "Yes". */
  section721cProperty?: boolean;
  /* Per-property gain deferral election (26 CFR 1.721(c)-3(b)); absent defaults to the partnership-level answer. */
  gainDeferralApplied?: boolean;
  /* 26 CFR 1.721(c)-3(b)(1)(ii): ECI/treaty-waiver alternative permitting a non-remedial section 704(c) method. */
  effectivelyConnectedException?: boolean;
  /*
   * Section 904(f)(3): property "used predominantly without the United States
   * in a trade or business" in the 3 years before the transfer, and a material
   * factor in the realization of income (usc-26-2025::sec::s904::f-3-A, f-3-C).
   * Asked for appreciated property other than cash.
   */
  usedPredominantlyAbroad?: boolean;
  /* Section 904(d) foreign tax credit separate category for section 904(f)(3)/(f)(5)(F) recapture. */
  foreignTaxCreditCategory?: ForeignIncomeCategory;
  /* The Form 4797 (business_property_sale.<slug>) or Form 8949 (account.<slug>.trades.<id>) fact reporting col (g) gain. */
  reportedOnSaleKey?: string;
}

/* One Part II row: a disposition by the partnership of property the filer contributed. */
export interface ScheduleODisposition {
  /* Column (a). */
  propertyDescription: string;
  /* Columns (a) and (b): substituted basis property received in a nonrecognition exchange ("See Attached", part-ii-4::b01). */
  substitutedBasisProperty?: boolean;
  /* Column (b), YYYY-MM-DD; optional when substitutedBasisProperty is true. */
  originalTransferDate?: string;
  /* Column (c), YYYY-MM-DD. */
  dispositionDate: string;
  /* Column (d): "for example, by sale or exchange" (part-ii-4::b02). */
  manner: string;
  /* Columns (e) to (h), in the partnership's functional currency; 0 for none. */
  partnershipGain: number;
  partnershipRecapture: number;
  gainAllocated: number;
  /* Column (h): optional when section1254Recapture is true ("See Attached"). */
  recaptureAllocated?: number;
  /* Column (h): partner-level section 1254 natural resource recapture (26 CFR 1.1254-5(b)(1)). */
  section1254Recapture?: boolean;
}

/* Line 3: the filer's interests, in percent (0 to 100). Profits, losses and deductions default to the capital interest. */
export interface ScheduleOInterests {
  capital: number;
  profits?: number;
  losses?: number;
  deductions?: number;
}

export interface ForeignPartnershipTransferFactValue {
  /* Part I: each property contributed in 2025; absent or empty when the filer reports only Part II. */
  transfers?: PartnershipScheduleOTransfer[];
  /* Line 3(a) and 3(b): immediately before and after the transfer (line-3::b01). */
  interestsBefore?: ScheduleOInterests;
  interestsAfter?: ScheduleOInterests;
  /* Supplemental: "if you contributed property to a foreign partnership as part of a wider transaction, briefly describe the entire transaction" (line-3::b01). */
  widerTransaction?: string;
  /* Line 2: a platform contribution (Regulations section 1.482-7(c)(1)); asked when an intangible is transferred. */
  platformContribution?: boolean;
  /* Section 721(b): the partnership would be an investment company if it were incorporated; asked with appreciated property. */
  investmentCompanyPartnership?: boolean;
  /* Regulations section 1.721(c)-2(c): the de minimis exception; asked with section 721(c) property. */
  deMinimisException?: boolean;
  /*
   * Section 904(f)(3) and (f)(5)(F): the overall foreign loss and separate
   * limitation loss not yet recaptured for 2025 or an earlier year, in U.S.
   * dollars. Asked when a property was used predominantly abroad.
   */
  foreignLossBalance?: number;
  /* Section 904(f)(3) and (f)(5)(F) unrecaptured loss balances by section 904(d) FTC category, in U.S. dollars. */
  foreignLossBalancesByCategory?: Partial<Record<ForeignIncomeCategory, number>>;
  /* Part II rows. */
  dispositions?: ScheduleODisposition[];
}

export interface ForeignPartnershipTransferFact {
  key: string;
  /* The answers as recorded; an answer of the wrong type is left out. */
  value: ForeignPartnershipTransferAnswers;
}

/* A recorded fact, each answer kept only when it has the right type. */
export interface ForeignPartnershipTransferAnswers extends Partial<
  Omit<
    ForeignPartnershipTransferFactValue,
    "transfers" | "dispositions" | "interestsBefore" | "interestsAfter"
  >
> {
  transfers: Array<Partial<PartnershipScheduleOTransfer>>;
  dispositions: Array<Partial<ScheduleODisposition>>;
  interestsBefore?: Partial<ScheduleOInterests>;
  interestsAfter?: Partial<ScheduleOInterests>;
}

export const FOREIGN_PARTNERSHIP_TRANSFER_PART = "schedule_o";
const FOREIGN_PARTNERSHIP_CATEGORY = "foreign";

export function makeForeignPartnershipTransferKey(slug: string): string {
  return makeForeignPartnershipPartKey(slug, FOREIGN_PARTNERSHIP_TRANSFER_PART);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const recordOf = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

const amountOf = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

const flagOf = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;

const dateOf = (value: unknown): string | undefined => (isIsoDate(value) ? value : undefined);

const listOf = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.map(recordOf) : [];

function oneOf<T extends string>(choices: readonly T[], value: unknown): T | undefined {
  return choices.find((choice) => choice === value);
}

function transferOf(row: Record<string, unknown>): Partial<PartnershipScheduleOTransfer> {
  return {
    kind: oneOf(SCHEDULE_O_PROPERTY_KINDS, row.kind),
    transferDate: dateOf(row.transferDate),
    description: textOf(row.description),
    generalDescription: textOf(row.generalDescription),
    fairMarketValue: amountOf(row.fairMarketValue),
    basis: amountOf(row.basis),
    recoveryPeriod: textOf(row.recoveryPeriod),
    section704cMethod: oneOf(SECTION_704C_METHODS, row.section704cMethod),
    section721cProperty: flagOf(row.section721cProperty),
    gainDeferralApplied: flagOf(row.gainDeferralApplied),
    effectivelyConnectedException: flagOf(row.effectivelyConnectedException),
    usedPredominantlyAbroad: flagOf(row.usedPredominantlyAbroad),
    foreignTaxCreditCategory: oneOf(FOREIGN_INCOME_CATEGORIES, row.foreignTaxCreditCategory),
    reportedOnSaleKey: textOf(row.reportedOnSaleKey),
  };
}

function dispositionOf(row: Record<string, unknown>): Partial<ScheduleODisposition> {
  return {
    propertyDescription: textOf(row.propertyDescription),
    substitutedBasisProperty: flagOf(row.substitutedBasisProperty),
    originalTransferDate: dateOf(row.originalTransferDate),
    dispositionDate: dateOf(row.dispositionDate),
    manner: textOf(row.manner),
    partnershipGain: amountOf(row.partnershipGain),
    partnershipRecapture: amountOf(row.partnershipRecapture),
    gainAllocated: amountOf(row.gainAllocated),
    recaptureAllocated: amountOf(row.recaptureAllocated),
    section1254Recapture: flagOf(row.section1254Recapture),
  };
}

function balancesByCategoryOf(
  value: unknown,
): Partial<Record<ForeignIncomeCategory, number>> | undefined {
  if (!isRecord(value)) return undefined;
  const entries = FOREIGN_INCOME_CATEGORIES.flatMap((category) => {
    const amount = amountOf(value[category]);
    return amount === undefined ? [] : ([[category, amount]] as const);
  });
  return Object.fromEntries(entries);
}

function interestsOf(value: unknown): Partial<ScheduleOInterests> | undefined {
  if (!isRecord(value)) return undefined;
  return {
    capital: amountOf(value.capital),
    profits: amountOf(value.profits),
    losses: amountOf(value.losses),
    deductions: amountOf(value.deductions),
  };
}

/* The recorded answers, each kept only when it has the right type. */
export function readForeignPartnershipTransfer(value: unknown): ForeignPartnershipTransferAnswers {
  const row = recordOf(value);
  return {
    transfers: listOf(row.transfers).map(transferOf),
    interestsBefore: interestsOf(row.interestsBefore),
    interestsAfter: interestsOf(row.interestsAfter),
    widerTransaction: textOf(row.widerTransaction),
    platformContribution: flagOf(row.platformContribution),
    investmentCompanyPartnership: flagOf(row.investmentCompanyPartnership),
    deMinimisException: flagOf(row.deMinimisException),
    foreignLossBalance: amountOf(row.foreignLossBalance),
    foreignLossBalancesByCategory: balancesByCategoryOf(row.foreignLossBalancesByCategory),
    dispositions: listOf(row.dispositions).map(dispositionOf),
  };
}

/* The Schedule O fact of one partnership, or undefined when none is recorded. */
export function foreignPartnershipTransferOf(
  facts: ReadonlyArray<FactRow>,
  slug: string,
): ForeignPartnershipTransferFact | undefined {
  const key = makeForeignPartnershipTransferKey(slug);
  const row = facts.find(
    (each) => each.category === FOREIGN_PARTNERSHIP_CATEGORY && each.key === key,
  );
  return row === undefined ? undefined : { key, value: readForeignPartnershipTransfer(row.value) };
}
