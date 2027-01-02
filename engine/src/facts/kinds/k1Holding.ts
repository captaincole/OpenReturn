/*
 * The holding: the owner's answers about one K-1 entity that no K-1 prints.
 * One fact per entity, category k1, keyed by the same id as the entity's K-1
 * fact (scheduleK1.ts). The loss limits (federal/passThrough/limits.ts) read
 * it in the order the law sets: basis, at-risk, passive, excess business loss
 * (irs-1120sk1-inst-2025::sec::additional-information::b01).
 *
 * The limits read owner, materiallyParticipated, the Form 7203 fields (basis
 * at the start, contributions, loans, carried basis losses), the partner's
 * basis at the start, allInvestmentAtRisk, the passive answers (active
 * participation, real estate professional, the net income source),
 * carriedLosses, disposedOfEntirely, disposedToSpouse, partialDisposal and
 * gainOnDisposition. stockAcquiredAs is here for Form 7203's header.
 */

import { isIsoDate } from "./depreciation.js";
import { isK1Section163jAnswers, type K1Section163jAnswers } from "./k1Section163j.js";
import type { PartnerLiabilities } from "./scheduleK1.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * Losses and deductions an S corporation shareholder or a partner could not
 * deduct last year because of the basis limit, by item, positive amounts: last
 * year's Form 7203 Part III column (e), this year's column (b), or the
 * Partner's Basis Worksheet line 15 columns E and B. They keep their character
 * (irs-7203-inst-2025::sec::part-iii::b01) and are carried forward indefinitely
 * (irs-7203-inst-2025::sec::basis-limitations::b01).
 */
export interface K1CarriedBasisLosses {
  /* Line 35. */
  ordinaryBusinessLoss?: number;
  /* Line 36. */
  netRentalRealEstateLoss?: number;
  /* Line 37. */
  otherNetRentalLoss?: number;
  /* Line 38, the short-term part. */
  netShortTermCapitalLoss?: number;
  /* Line 38, the long-term part. */
  netLongTermCapitalLoss?: number;
  /* Line 39. */
  netSection1231Loss?: number;
  /* Line 40. */
  otherLoss?: number;
  /* Line 41. */
  section179Deduction?: number;
  /* Line 42: cash contributions to 60% organizations (Schedule K-1 box 12 code A). */
  cashCharitableContributions?: number;
  /* Line 42: every other kind of contribution (box 12 codes B to G). */
  otherCharitableContributions?: number;
  /* Line 43. */
  investmentInterestExpense?: number;
  /* Line 44. */
  section59eExpenditures?: number;
  /* Line 45. */
  otherDeductions?: number;
  /* Line 46. */
  foreignTaxes?: number;
}

/* Losses held back from earlier years, by the limit that held them, positive amounts. */
export interface K1CarriedLosses {
  /* Not allowed by the basis limit, by item (Form 7203 Part III column (b)). */
  basis?: K1CarriedBasisLosses;
  /*
   * Not allowed by the at-risk limit (irs-1120sk1-inst-2025::sec::at-risk-limitations::b03),
   * by item, with the same names as basis. Each item keeps its kind on this
   * year's Form 6198: a box 1 loss on line 1 (irs-6198-inst-2025::sec::part-i-2::b01),
   * and "The remaining portion of each deduction or loss item from the activity
   * is disallowed and must be carried over to next year"
   * (::part-iv-deductible-loss::b02). Last year's Form 6198 shows only the total,
   * so the owner splits it by item from last year's allocation.
   */
  atRisk?: K1CarriedBasisLosses;
  /* Prior-year unallowed passive loss (irs-1120sk1-inst-2025::sec::passive-activity-limitations::b08). Form 8582. */
  passive?: number;
}

/* One year of a carried ordinary loss (K1HoldingFactValue.carriedLossYears): positive amounts. */
export interface K1CarriedLossYear {
  year: number;
  loss: number;
  /* For an SSTB, the part that counted that year: none above the phase-in range. */
  qualified: number;
}

const isNonNegative = (value: unknown): boolean =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const isCarriedLossYears = (value: unknown): boolean =>
  value === undefined ||
  (Array.isArray(value) &&
    value.every(
      (entry) =>
        typeof entry === "object" &&
        entry !== null &&
        Number.isInteger((entry as K1CarriedLossYear).year) &&
        isNonNegative((entry as K1CarriedLossYear).loss) &&
        isNonNegative((entry as K1CarriedLossYear).qualified),
    ));

/* The sources of passive net income that is treated as nonpassive (K1HoldingFactValue.netIncomeSource). */
export const K1_NET_INCOME_SOURCES = [
  "none",
  "rental_to_nonpassive_activity",
  "nondepreciable_rental",
  "development_rental",
  "significant_participation",
  "equity_financed_lending",
] as const;

export type K1NetIncomeSource = (typeof K1_NET_INCOME_SOURCES)[number];

/*
 * A sale, redemption or other disposal of part of an S corporation
 * shareholder's stock this year (Schedule K-1 item H: fewer shares at the end
 * than at the start). The first Form 7203 figures the stock basis of the
 * shares disposed of at the date of the sale (irs-7203-inst-2025::sec::line-13::b01,
 * ::item-c::b01).
 */
export interface K1PartialDisposal {
  /*
   * The day of the disposal, YYYY-MM-DD. The shareholder holds the shares
   * through that day (26 CFR 1.1377-1(a)(2)(ii)), so they take their share of
   * the year's items for each day up to it.
   */
  date: string;
  /* The basis at the start of the corporation's tax year of the shares disposed of: their part of Form 7203 line 1. */
  basisAtStart: number;
  /* The part of box 16 code D the corporation paid on those shares before the disposal; 0 if none. */
  distributions: number;
}

export interface K1HoldingFactValue {
  /* On a joint return, whose K-1 it is: the shareholder, partner or beneficiary it names. */
  owner?: "taxpayer" | "spouse";
  /*
   * The owner materially participated in the entity's trade or business
   * activities (the seven tests, irs-1120sk1-inst-2025::sec::passive-activity-limitations::b04
   * to ::b07). True makes them nonpassive (::b08). Asked for every K-1 with a
   * trade or business item.
   */
  materiallyParticipated?: boolean;
  /*
   * The owner actively participated in the entity's rental real estate, for
   * the $25,000 special allowance (::b09, ::b10): Form 8582 Part IV. A limited
   * partner cannot (irs-1065k1-inst-2025::sec::passive-activity-limitations::b16),
   * so a partnership K-1 that names a limited partner does not ask.
   */
  activelyParticipated?: boolean;
  /*
   * The owner, or on a joint return the spouse, was a real estate professional
   * and materially participated in the entity's rental real estate (::b02):
   * the rental is then nonpassive. Asked for a partnership K-1 with a rental
   * item, and for a K-1 with a rental real estate credit (box 15 codes C to F,
   * federal/3800/sources.ts).
   */
  realEstateProfessional?: boolean;
  /*
   * The owner acquired the interest in the entity before 1990: a passive
   * low-income housing credit then goes on Form 8582-CR Worksheet 2, Part III,
   * "regardless of the date the property was placed in service"; else
   * Worksheet 3 (irs-8582cr-inst-2025::sec::reporting-credits-from-the-activities::b02).
   * Asked for a K-1 with a passive low-income housing credit.
   */
  interestAcquiredBefore1990?: boolean;
  /*
   * The entity's trade or business is trading in financial instruments or
   * commodities (section 475(e)(2)): its business income stays in net
   * investment income though the owner materially participates
   * (usc-26-2025::sec::s1411::c-2; the test is made at the entity's level,
   * cfr-26-2025::sec::s1.1411-4::b-2). Absent: not a trading business.
   */
  tradesFinancialInstruments?: boolean;
  /*
   * A partnership's passive activity whose net income is recharacterized as
   * nonpassive (irs-8582-inst-2025::sec::recharacterization-of-passive-income::b01;
   * irs-pub-925-2025::sec::disclosure-requirement::b04, ::b05):
   * - none: none of the sources below;
   * - rental_to_nonpassive_activity: the partnership rents property to a trade
   *   or business in which the owner materially participates
   *   (irs-pub-925-2025::sec::rental-of-property-to::b01);
   * - nondepreciable_rental: less than 30% of the unadjusted basis of the
   *   rented property is subject to depreciation (::rental-of-nondepreciable-property::b01);
   * - development_rental: rental incidental to a development activity, sold
   *   at a gain within 12 months of the first rental (::rental-of-property-incidental::b01);
   * - significant_participation: a trade or business the owner took part in
   *   for more than 100 hours without material participation (::significant-participation::b01);
   * - equity_financed_lending: a passive equity-financed lending activity (::totals-1-000::b01).
   * Asked for a partnership K-1 whose passive activity has net income after
   * its carried passive loss.
   */
  netIncomeSource?: K1NetIncomeSource;
  /*
   * S corporation stock basis at the start of the corporation's tax year (Form
   * 7203 line 1): last year's line 15. Asked when the K-1 has a loss, a
   * deduction, a distribution or a carried basis loss.
   */
  stockBasisAtStart?: number;
  /*
   * Capital contributed or stock bought during the year (Form 7203 line 2), or
   * a partnership interest bought and money or property contributed (the
   * Partner's Basis Worksheet line 2, irs-1065k1-inst-2025::sec::line-2::b01);
   * absent means none.
   */
  capitalContributions?: number;
  /*
   * The balance of the shareholder's loans to the corporation at the start of
   * the year (Form 7203 line 16, column (d)); absent means no loans.
   */
  loanBalanceAtStart?: number;
  /* New loans to the corporation during the year (Form 7203 line 17, column (d)); absent means none. */
  newLoans?: number;
  /*
   * Debt basis of those loans at the start of the year (Form 7203 line 21,
   * column (d)): below the balance when losses reduced it. Asked when the
   * shareholder has loans and stock basis does not cover the losses.
   */
  debtBasisAtStart?: number;
  /* How the stock was acquired (Form 7203 item D). */
  stockAcquiredAs?: "original_shareholder" | "purchased" | "inherited" | "gift" | "other";
  /*
   * Adjusted basis of the partnership interest at the start of the year, its
   * share of liabilities included: the Partner's Basis Worksheet line 1, last
   * year's line 18 (irs-1065k1-inst-2025::sec::line-1::b01). Asked when the
   * K-1 has a loss, a deduction, a distribution or a carried basis loss.
   */
  partnershipBasisAtStart?: number;
  /*
   * Schedule K-1 (Form 8865) only: the partner's share of the partnership's
   * liabilities at the start and the end of the year. Its face prints no such
   * item (the Form 1065 K-1's item K1), and the Partner's Basis Worksheet
   * lines 3a and 3b need both ends (irs-1065k1-inst-2025::sec::line-3a::b01,
   * ::line-3b::b01). Asked when the worksheet runs; an empty object is no share.
   */
  foreignLiabilitiesAtStart?: PartnerLiabilities;
  foreignLiabilitiesAtEnd?: PartnerLiabilities;
  /*
   * All of the investment in the activity is at risk (Form 6198 not needed). The
   * at-risk stage asks for it when the K-1 has a loss or deduction from the activity.
   */
  allInvestmentAtRisk?: boolean;
  /* Losses held back from earlier years, by limit. */
  carriedLosses?: K1CarriedLosses;
  /*
   * The qualified part (QBI) of the ordinary business loss in carriedLosses.basis,
   * a positive amount: the QBI Loss Tracking Worksheet's column I
   * (irs-8995-inst-2025::sec::specific-instructions-2::b01). Losses from before
   * 2018 are not qualified (::determining-your-qualified-business::b03).
   * For a specified service business, it is the part that counted in the year
   * the loss arose: all at or below that year's threshold, that year's
   * percentage within the range, none above it
   * (cfr-26-2025::sec::s1.199a-3::b-1-iv-C-2). The worksheet's amount already
   * has this; no percentage applies again.
   * Asked when a carried ordinary loss is allowed this year.
   */
  carriedQualifiedBusinessLoss?: number;
  /*
   * The carried ordinary loss by the year it arose, the rows of the QBI Loss
   * Tracking Worksheet: each year's loss still carried and its qualified part
   * (0 for a year before 2018). The loss is used oldest year first
   * (cfr-26-2025::sec::s1.199a-3::b-1-iv-A). Asked only when part of the
   * carried loss is allowed this year and part of it is qualified.
   */
  carriedLossYears?: K1CarriedLossYear[];
  /*
   * The qualified part (QBI) of passive or at-risk losses carried from earlier
   * years (carriedLosses.passive / carriedLosses.atRisk), a positive amount
   * (0 if pre-2018 or non-qualified): Form 8995 line 3 / Form 8995-A Schedule C
   * line 2 (irs-8995-inst-2025::sec::line-3::b01; cfr-26-2025::sec::s1.199a-3::b-1-iv).
   * For a specified service business, the part that counted in the year each
   * loss arose, as in carriedQualifiedBusinessLoss.
   */
  carriedPassiveQualifiedBusinessLoss?: number;
  /*
   * The owner disposed of the entire interest this year: a sale of S corporation
   * stock (a redemption or a liquidation of all of it included) or of a
   * partnership interest, or a trust that ended
   * (irs-1120sk1-inst-2025::sec::sale-of-s-corporation-stock::b01). For a
   * partnership it means a fully taxable disposition to an unrelated person,
   * which releases the carried passive losses
   * (irs-8582-inst-2025::sec::former-passive-activities::b02).
   */
  disposedOfEntirely?: boolean;
  /*
   * S corporation: all of the stock went to a spouse, or to a former spouse
   * incident to divorce (section 1041(a)). The losses the basis limit holds
   * back then carry to the spouse (section 1366(d)(2)(B)); after any other
   * disposal of all of the stock they are lost (26 CFR 1.1366-2(a)(6)).
   * Asked when disposedOfEntirely is true and a loss is above the basis.
   */
  disposedToSpouse?: boolean;
  /* S corporation: the disposal of part of the stock this year; asked when the K-1's item H shows fewer shares at the end. */
  partialDisposal?: K1PartialDisposal;
  /*
   * The gain (a loss negative) on that disposition, as the owner reports it on
   * Form 8949: it decides whether the activity has an overall gain or loss
   * (irs-8582-inst-2025::sec::reporting-an-entire-disposition-on-form-4797-or::b01).
   * Asked for a partnership K-1 when disposedOfEntirely is true.
   */
  gainOnDisposition?: number;
  /*
   * California return: the net capital gain (a loss negative) on the entity's
   * California Schedule K-1 (100S, 541, 565 or 568), which Schedule D (540)
   * line 2 combines: "Combine gain(s) and loss(es) from all California
   * Schedule(s) K-1" (ca-540-sched-d-inst-2025::sec::line-2-net-gain-or-loss-shown-on-california-schedule-s-k-1-100s-541-565-and-568::b01).
   * Asked when the federal K-1 sends a capital gain or loss to Schedule D and
   * Schedule D (540) or Schedule D (540NR) files (its line 2 is the same).
   */
  californiaCapitalGain?: number;
  /*
   * California return: the California adjustment, column (c) of the entity's
   * California Schedule K-1, of the items the federal K-1 sends to Schedule E:
   * positive when California's amount is more income, negative when less
   * (Schedule CA (540) line 5 column C or B; ca-540-sched-ca-inst-2025::sec::line-5-rental-real-estate-royalties-partnerships-s-corporations-trusts-etc::b01,
   * ::b02). 0 when there is no difference. Asked when the K-1 has a Schedule E
   * item and FTB 3801 does not file.
   */
  californiaScheduleEAdjustment?: number;
  /* Form 8990: the entity's statement amounts that no K-1 box prints (k1Section163j.ts). */
  section163j?: K1Section163jAnswers;
}

const HOLDING_PREFIX = "k1.holding.";

/* The same id as the entity's K-1 fact (makeSCorporationK1FactKey and the others). */
export function makeK1HoldingFactKey(entityId: string): string {
  return `${HOLDING_PREFIX}${entityId}`;
}

export function isK1HoldingFactKey(key: string): boolean {
  return (
    key.startsWith(HOLDING_PREFIX) &&
    key.length > HOLDING_PREFIX.length &&
    !key.includes(".", HOLDING_PREFIX.length)
  );
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isOptionalAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

const isOptionalSigned = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value));

const isOptionalBoolean = (value: unknown): boolean =>
  value === undefined || typeof value === "boolean";

const AMOUNT_FIELDS = [
  "stockBasisAtStart",
  "capitalContributions",
  "loanBalanceAtStart",
  "newLoans",
  "debtBasisAtStart",
  "partnershipBasisAtStart",
  "carriedQualifiedBusinessLoss",
  "carriedPassiveQualifiedBusinessLoss",
] as const;

/* The items a basis loss is carried by; any other key makes the holding malformed. */
export const CARRIED_BASIS_LOSS_ITEMS = [
  "ordinaryBusinessLoss",
  "netRentalRealEstateLoss",
  "otherNetRentalLoss",
  "netShortTermCapitalLoss",
  "netLongTermCapitalLoss",
  "netSection1231Loss",
  "otherLoss",
  "section179Deduction",
  "cashCharitableContributions",
  "otherCharitableContributions",
  "investmentInterestExpense",
  "section59eExpenditures",
  "otherDeductions",
  "foreignTaxes",
] as const satisfies ReadonlyArray<keyof K1CarriedBasisLosses>;

const isAmountsByKey = (value: unknown, keys: ReadonlyArray<string>): boolean =>
  value === undefined ||
  (isRecord(value) &&
    Object.entries(value).every(([key, amount]) => keys.includes(key) && isOptionalAmount(amount)));

const LIABILITY_FIELDS = ["nonrecourse", "qualifiedNonrecourseFinancing", "recourse"] as const;

const isLiabilities = (value: unknown): boolean =>
  value === undefined ||
  (isRecord(value) && LIABILITY_FIELDS.every((field) => isOptionalAmount(value[field])));

/* The three limits a loss can be carried under; any other key makes the holding malformed. */
function isCarriedLosses(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  const { basis, atRisk, ...others } = value;
  return (
    isAmountsByKey(basis, CARRIED_BASIS_LOSS_ITEMS) &&
    isAmountsByKey(atRisk, CARRIED_BASIS_LOSS_ITEMS) &&
    isAmountsByKey(others, ["passive"])
  );
}

const ACQUIRED_AS: ReadonlyArray<unknown> = [
  undefined,
  "original_shareholder",
  "purchased",
  "inherited",
  "gift",
  "other",
];

const BOOLEAN_FIELDS = [
  "disposedToSpouse",
  "materiallyParticipated",
  "activelyParticipated",
  "realEstateProfessional",
  "interestAcquiredBefore1990",
  "tradesFinancialInstruments",
  "allInvestmentAtRisk",
  "disposedOfEntirely",
] as const;

const isPartialDisposal = (value: unknown): boolean =>
  value === undefined ||
  (isRecord(value) &&
    isIsoDate(value.date) &&
    typeof value.basisAtStart === "number" &&
    isOptionalAmount(value.basisAtStart) &&
    typeof value.distributions === "number" &&
    isOptionalAmount(value.distributions));

function isHolding(value: unknown): value is K1HoldingFactValue {
  if (!isRecord(value)) return false;
  return (
    (value.owner === undefined || value.owner === "taxpayer" || value.owner === "spouse") &&
    AMOUNT_FIELDS.every((field) => isOptionalAmount(value[field])) &&
    isOptionalSigned(value.gainOnDisposition) &&
    isOptionalSigned(value.californiaCapitalGain) &&
    isOptionalSigned(value.californiaScheduleEAdjustment) &&
    BOOLEAN_FIELDS.every((field) => isOptionalBoolean(value[field])) &&
    ACQUIRED_AS.includes(value.stockAcquiredAs) &&
    (value.netIncomeSource === undefined ||
      (K1_NET_INCOME_SOURCES as ReadonlyArray<unknown>).includes(value.netIncomeSource)) &&
    isCarriedLosses(value.carriedLosses) &&
    isLiabilities(value.foreignLiabilitiesAtStart) &&
    isLiabilities(value.foreignLiabilitiesAtEnd) &&
    isCarriedLossYears(value.carriedLossYears) &&
    isPartialDisposal(value.partialDisposal) &&
    isK1Section163jAnswers(value.section163j)
  );
}

/* Each holding fact whose fields have their types, by key; a malformed one is listed. */
export function readK1HoldingFacts(facts: ReadonlyArray<FactRow>): {
  holdings: Map<string, K1HoldingFactValue>;
  malformedKeys: string[];
} {
  const rows = facts.filter((fact) => fact.category === "k1" && isK1HoldingFactKey(fact.key));
  return {
    holdings: new Map(
      rows
        .filter((row) => isHolding(row.value))
        .map((row) => [row.key, row.value as K1HoldingFactValue]),
    ),
    malformedKeys: rows.filter((row) => !isHolding(row.value)).map((row) => row.key),
  };
}
