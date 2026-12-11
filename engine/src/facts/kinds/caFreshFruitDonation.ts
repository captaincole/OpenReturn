/*
 * FTB 3814, the new donated fresh fruits or vegetables credit: 15% of the
 * qualified value of fresh fruits, vegetables or other qualified donation
 * items that a grower or processor donates to a California food bank
 * (ca-3814-inst-2025::sec::b-description::b01). The food bank gives the donor
 * a certificate, which the donor keeps and shows the FTB "only upon request"
 * (ca-3814-inst-2025::sec::c-qualifications::b02), so no document comes with
 * it: the taxpayer states each donation from the certificate and the month's
 * sales records.
 *
 * Four inputs: one fact per donation (Part I, one row each), where the
 * federal return deducted the cost of the donated items (the deduction the
 * credit reduces), one fact per entity that passed a credit through on a
 * Schedule K-1 (100S, 541, 565 or 568) (Part II line 3), and last year's
 * carryover (Part II line 4). The credit is stated as the K-1 prints it; the
 * entity reduces its own California deduction at the entity level (R&TC
 * 17039(f), 17053.88.5(c)), and any Schedule E K-1 California adjustment is
 * stated on k1.holding.<entityId> (californiaScheduleEAdjustment).
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * "The qualified value is calculated by using the weighted average wholesale
 * price based on the qualified taxpayer's total like grade wholesale sales of
 * the donated item sold within the calendar month of the qualified taxpayer's
 * donation. If no wholesale sales of the donated item have occurred in the
 * calendar month ..., the qualified value will be equal to the nearest
 * regional wholesale market price for the calendar month of the donation
 * based on the same grade products as published by the United States
 * Department of Agriculture's Agricultural Marketing Service"
 * (ca-3814-inst-2025::sec::c-qualifications::b01). The certificate carries
 * "the qualified value of the donated products ... as initially provided by
 * the taxpayer" (::c-qualifications::b02), so a value already on the
 * certificate can be stated as it is.
 */
export type CaFreshFruitValuation =
  | {
      method: "own_wholesale_sales";
      /* The month's like grade wholesale sales of the item, in dollars. */
      wholesaleSalesDollars: number;
      /* The same sales in the unit of the quantity donated (pounds, cases, dozens). */
      wholesaleSalesUnits: number;
    }
  | {
      method: "usda_market_price";
      /* The nearest regional wholesale market price for the month, per unit of the quantity. */
      marketPricePerUnit: number;
    }
  | {
      method: "certificate";
      /* The qualified value as the food bank's certificate prints it. */
      qualifiedValue: number;
    };

/* One donation: one row of Part I (ca-3814-inst-2025::sec::specific-line-instructions::b01). */
export interface CaFreshFruitDonationFactValue {
  /* Column (a): the date of the donation, YYYY-MM-DD. */
  date: string;
  /* Column (b): the type of product, as the certificate names it ("Navel oranges"). */
  productType: string;
  /* Column (c): the quantity donated, in `unit`. */
  quantity: number;
  /* The unit of the quantity, as the certificate gives it ("lbs", "cases"). */
  unit: string;
  /*
   * Column (d): "the county in which the products originated"
   * (::specific-line-instructions::b01), the name without the word County.
   */
  county: string;
  valuation: CaFreshFruitValuation;
}

/*
 * Where the federal return deducted the cost of the donated items: "Any
 * deduction allowed for these same costs must be reduced by the amount of
 * credit figured for the current taxable year" (ca-3814-inst-2025::sec::line-1::b01).
 * A farm's costs of growing on Schedule F, a processor's costs on Schedule C,
 * a charitable deduction for the food on Schedule A, or no deduction at all.
 */
export type CaFreshFruitDeductedOn = "schedule_f" | "schedule_c" | "schedule_a" | "not_deducted";

export interface CaFreshFruitDeductionFactValue {
  deductedOn: CaFreshFruitDeductedOn;
  /*
   * Actual cost deducted on the federal return for the donated items, when
   * known; the Schedule CA deduction reduction cannot exceed the deduction
   * otherwise allowed for those costs (ca-rtc-2025::sec::s17053.88.5::c;
   * ca-3814-inst-2025::sec::line-1::b01). Absent: the full Part II line 2
   * credit is used.
   */
  deductedCost?: number;
  /*
   * The items were grown or processed by a single member LLC that is
   * disregarded for tax purposes. The credit's use is then limited to the tax
   * on that LLC's income (ca-3814-inst-2025::sec::d-limitations::b03), which
   * the engine does not figure. Absent: the taxpayer donated them directly.
   */
  throughDisregardedSmllc?: boolean;
}

/* Part II line 3: one entity's pass-through credit (ca-3814-inst-2025::sec::line-3::b01). */
export interface CaFreshFruitPassThroughFactValue {
  /* The entity's name. */
  entityName: string;
  /* The entity's identification number. */
  entityId: string;
  /* The credit as the Schedule K-1 (100S, 541, 565 or 568) reports it. */
  credit: number;
}

export interface CaFreshFruitDonationFact {
  key: string;
  value: CaFreshFruitDonationFactValue;
}

export interface CaFreshFruitPassThroughFact {
  key: string;
  value: CaFreshFruitPassThroughFactValue;
}

export const CA_FRESH_FRUIT_KEYS = {
  /* Where the cost of the donated items was deducted: a CaFreshFruitDeductionFactValue. */
  deduction: "ca_fresh_fruit.deduction",
  /* Part II line 4: the 2024 FTB 3814 line 7, "Credit carryover from prior year" (the form). A number; 0 when none. */
  carryover: "prior_year.ca_fresh_fruit_credit_carryover",
  /*
   * A boolean: a prior-year carryover on Part II line 4 includes a credit
   * generated before January 1, 2019, which carries over for seven years
   * (ca-3814-inst-2025::sec::f-carryover::b01; ca-rtc-2025::sec::s17053.88.5::f)
   * — so 2017 credits expired after 2024 and 2018 credits expire after 2025 —
   * unless extended by prior $5,000,000 limitation years (R&TC 17039.4(i)).
   * Absent: the carryover is from 2019 or later.
   */
  carryoverPre2019: "ca_fresh_fruit.carryover_pre_2019",
  /*
   * A boolean, asked only when carryoverPre2019 is true: the carryover on Part
   * II line 4 includes credit generated in 2017. That credit carried over to
   * 2018 through 2024 and is gone in 2025 unless the $5,000,000 limitation of
   * 2020, 2021 or 2024 denied it (ca-rtc-2025::sec::s17039.3::f,
   * ::s17039.4::i). False: the credit before 2019 is from 2018, which carries
   * over through 2025 (ca-rtc-2025::sec::s17053.88.5::f).
   */
  carryoverIncludes2017: "ca_fresh_fruit.carryover_includes_2017",
  /*
   * A number, asked only when carryoverIncludes2017 is true: the part of the
   * Part II line 4 carryover that is credit generated in 2017. It is gone in
   * 2025 unless a business credit limitation denied it, so FTB 3814 then asks
   * prior_year.ca_business_credit_limitation_denied (caCreditLimitation.ts).
   */
  carryover2017Part: "ca_fresh_fruit.carryover_2017_part",
  /*
   * A number, asked only after a yes to the limitation answer: the part of
   * the 2017 credit that the $5,000,000 limitation of 2020, 2021 or 2024 did
   * not allow, so its period runs into 2025 (ca-rtc-2025::sec::s17039.3::f,
   * ::s17039.4::i). 0 when no 2017 credit was denied.
   */
  carryover2017Extended: "ca_fresh_fruit.carryover_2017_extended",
} as const;

const DONATION_CATEGORY = "self_employment";
const DONATION_PREFIX = "ca_fresh_fruit_donation.";
const PASS_THROUGH_CATEGORY = "state_local_tax";
const PASS_THROUGH_PREFIX = "ca_fresh_fruit_pass_through.";

const hasPrefix = (key: string, prefix: string): boolean => {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === prefix && parts[1] !== "";
};

export const makeCaFreshFruitDonationFactKey = (slug: string): string =>
  `${DONATION_PREFIX}${slug}`;

export const makeCaFreshFruitPassThroughFactKey = (slug: string): string =>
  `${PASS_THROUGH_PREFIX}${slug}`;

export const isCaFreshFruitDonationFactKey = (key: string): boolean =>
  hasPrefix(key, DONATION_PREFIX);

export const isCaFreshFruitPassThroughFactKey = (key: string): boolean =>
  hasPrefix(key, PASS_THROUGH_PREFIX);

/* Every donation fact, in the order recorded. */
export function getCaFreshFruitDonationFacts(
  facts: ReadonlyArray<FactRow>,
): CaFreshFruitDonationFact[] {
  return facts
    .filter((row) => row.category === DONATION_CATEGORY && isCaFreshFruitDonationFactKey(row.key))
    .map((row) => ({ key: row.key, value: row.value as CaFreshFruitDonationFactValue }));
}

/* Every pass-through credit fact, in the order recorded. */
export function getCaFreshFruitPassThroughFacts(
  facts: ReadonlyArray<FactRow>,
): CaFreshFruitPassThroughFact[] {
  return facts
    .filter(
      (row) => row.category === PASS_THROUGH_CATEGORY && isCaFreshFruitPassThroughFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as CaFreshFruitPassThroughFactValue }));
}
