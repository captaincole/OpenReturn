/*
 * Schedule 2 (Form 1040) additional taxes that no form of the engine figures and
 * no document prints in full, as the taxpayer states them. Each key is optional:
 * absent means none. The engine figures each line from the stated amounts
 * (federal/schedule-2/additionalTaxes.ts).
 *
 * - Line 14: the interest on the tax due on installment income from the sale of
 *   residential lots and timeshares under section 453(l)(3)
 *   (irs-1040-inst-2025::sec::line-14-2::b01). The interest is figured on the tax
 *   attributable to the year's payments, at the federal rate of the date of sale;
 *   the taxpayer states the interest.
 * - Line 15: each installment obligation that owes interest on the deferred tax
 *   under section 453A(c) (irs-1040-inst-2025::sec::line-15-2::b01): a sale with
 *   a sales price over $150,000, not farm property and not personal-use property
 *   (irs-pub-537-2025::sec::basis-of-repossessed-real-property-keep-for-your-records::b02).
 * - Line 17g: a charitable deduction for a fractional interest in tangible
 *   personal property that is recaptured this year
 *   (irs-pub-526-2025::sec::fractional-interest-in-tangible-personal::b01 to ::b03).
 *   The recaptured deduction is also income: a Schedule 1 other income fact, not this one.
 * - Line 17h: the interest amount under section 409A(a)(1)(B)(ii) on the
 *   income that W-2 box 12 code Z or Form 1099-MISC box 15 shows
 *   (irs-1040-inst-2025::sec::line-17h::b01). Asked when one of them has an amount.
 * - Line 17i: compensation from a section 457A plan that was not determinable
 *   until 2025, and the interest under section 457A(c)(2)
 *   (irs-1040-inst-2025::sec::line-17i::b01).
 * - Line 17j: the excess benefit a 5% owner received from a qualified plan, the
 *   part includible in income (irs-pub-560-2025::sec::tax-on-excess-benefits::b01).
 * - Line 17m: the value of the specified stock compensation of an insider of an
 *   expatriated corporation under section 4985 (irs-1040-inst-2025::sec::line-17m::b01).
 * - Line 17o: the income not effectively connected with a U.S. trade or business
 *   for the part of the year the taxpayer was a nonresident alien, with its rate
 *   (Form 1040-NR Schedule NEC; irs-1040-inst-2025::sec::line-17o::b01).
 * - Line 17a: the recapture of the credit for employer-provided childcare
 *   facilities, figured under section 45F(d) ("see Form 8882",
 *   irs-1040-inst-2025::sec::line-17a::b01). Form 8882 has no recapture line.
 * - Line 17z: "any taxes not reported elsewhere on your return or other
 *   schedules. List the type and amount of tax" (irs-1040-inst-2025::sec::line-17z::b01).
 *   Not the taxes the engine already lists there (Form 4255's penalties, Form
 *   8621 line 23, the Form 8978 adjustment).
 */

type FactRow = { key: string; value: unknown; category: string };

export const ADDITIONAL_TAX_KEYS = {
  /* Line 14: a number, the section 453(l)(3) interest in dollars and cents. */
  residentialLotInterest: "additional_taxes.section_453l_interest",
  /* Line 15: a list of DeferredTaxObligation. */
  deferredTaxObligations: "additional_taxes.section_453a_obligations",
  /* Line 17g: a FractionalInterestRecapture. */
  fractionalInterestRecapture: "additional_taxes.fractional_interest_recapture",
  /* Line 17h: a number, the section 409A interest amount in dollars and cents; 0 for none. */
  section409AInterest: "additional_taxes.section_409a_interest",
  /* Line 17i: a Section457ACompensation. */
  section457A: "additional_taxes.section_457a",
  /* Line 17j: a number, the excess benefit includible in income. */
  excessBenefits: "additional_taxes.section_72m5_excess_benefits",
  /* Line 17m: a number, the value of the specified stock compensation. */
  expatriatedStockCompensation: "additional_taxes.section_4985_stock_compensation",
  /* Line 17o: a list of NonresidentIncomeItem. */
  nonresidentIncome: "additional_taxes.nonresident_nec_income",
  /* Line 17a: a number, the childcare facilities credit recaptured, in dollars and cents. */
  childcareFacilityRecapture: "additional_taxes.childcare_facility_recapture",
  /* Line 17z: a list of OtherTax. */
  otherTaxes: "additional_taxes.other_taxes",
} as const;

export interface OtherTax {
  /* The type of tax as line 17z lists it. */
  type: string;
  amount: number;
}

/*
 * Deferred tax liability: the gain not recognized at the close of 2025 times the
 * maximum rate for its kind (usc-26-2025::sec::s453a::c-3). Applicable
 * percentage: the face amount of the obligations of the year of sale outstanding
 * at the close of that year, over $5 million, divided by that face amount; it is
 * fixed in the year of sale (irs-pub-537-2025::sec::step-2-compute-the-applicable-percentage::b01).
 */
export interface DeferredTaxObligation {
  /* The sale, in the taxpayer's words. */
  description: string;
  /* The gain on the obligation not recognized as of December 31, 2025. */
  unrecognizedGain: number;
  /* The gain's kind when recognized: ordinary income, or long-term capital gain. */
  gainKind: "ordinary" | "long_term_capital_gain";
  /*
   * The aggregate face amount of the installment obligations that arose in the
   * year of sale from sales over $150,000 and were outstanding at the close of
   * that year.
   */
  yearOfSaleFaceAmount: number;
}

export interface FractionalInterestRecapture {
  /* The charitable deduction recaptured (included in income) this year. */
  amountRecaptured: number;
  /* The interest on the recapture (usc-26-2025::sec::s170::o-3-A, "plus interest"); 0 for none. */
  interest: number;
}

export interface Section457ACompensation {
  /* The compensation included in income in 2025 because it became determinable. */
  amount: number;
  /* The interest amount under section 457A(c)(2); 0 for none. */
  interest: number;
}

export interface NonresidentIncomeItem {
  /* The income, in the taxpayer's words ("dividends from a U.S. corporation"). */
  description: string;
  amount: number;
  /* The rate on Form 1040-NR Schedule NEC: 0.30, or a lower treaty rate (0.10, 0.15, ...). */
  rate: number;
}

export interface AdditionalTaxAnswers {
  residentialLotInterest?: number;
  deferredTaxObligations?: DeferredTaxObligation[];
  fractionalInterestRecapture?: FractionalInterestRecapture;
  section409AInterest?: number;
  section457A?: Section457ACompensation;
  excessBenefits?: number;
  expatriatedStockCompensation?: number;
  nonresidentIncome?: NonresidentIncomeItem[];
  childcareFacilityRecapture?: number;
  otherTaxes?: OtherTax[];
}

const ADDITIONAL_TAXES_CATEGORY = "other";

const valueOf = (facts: ReadonlyArray<FactRow>, key: string): unknown =>
  facts.find((fact) => fact.category === ADDITIONAL_TAXES_CATEGORY && fact.key === key)?.value;

const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const asAmount = (value: unknown): number | undefined => (isAmount(value) ? value : undefined);

const asObligations = (value: unknown): DeferredTaxObligation[] | undefined =>
  Array.isArray(value) &&
  value.every(
    (item: Partial<DeferredTaxObligation>) =>
      isAmount(item.unrecognizedGain) &&
      isAmount(item.yearOfSaleFaceAmount) &&
      (item.gainKind === "ordinary" || item.gainKind === "long_term_capital_gain"),
  )
    ? (value as DeferredTaxObligation[])
    : undefined;

/* A stated list of section 453A obligations (California's list too, caOtherTaxes.ts); undefined when not one. */
export const readDeferredTaxObligations = (value: unknown): DeferredTaxObligation[] | undefined =>
  asObligations(value);

const asRecapture = (value: unknown): FractionalInterestRecapture | undefined => {
  const item = value as Partial<FractionalInterestRecapture> | undefined;
  return item && isAmount(item.amountRecaptured) && isAmount(item.interest)
    ? (item as FractionalInterestRecapture)
    : undefined;
};

const asSection457A = (value: unknown): Section457ACompensation | undefined => {
  const item = value as Partial<Section457ACompensation> | undefined;
  return item && isAmount(item.amount) && isAmount(item.interest)
    ? (item as Section457ACompensation)
    : undefined;
};

const asIncomeItems = (value: unknown): NonresidentIncomeItem[] | undefined =>
  Array.isArray(value) &&
  value.every(
    (item: Partial<NonresidentIncomeItem>) => isAmount(item.amount) && isAmount(item.rate),
  )
    ? (value as NonresidentIncomeItem[])
    : undefined;

const asOtherTaxes = (value: unknown): OtherTax[] | undefined =>
  Array.isArray(value) &&
  value.every((item: Partial<OtherTax>) => typeof item.type === "string" && isAmount(item.amount))
    ? (value as OtherTax[])
    : undefined;

/* The stated answers; a value of the wrong shape reads as not stated. */
export function readAdditionalTaxAnswers(facts: ReadonlyArray<FactRow>): AdditionalTaxAnswers {
  const keys = ADDITIONAL_TAX_KEYS;
  return {
    residentialLotInterest: asAmount(valueOf(facts, keys.residentialLotInterest)),
    deferredTaxObligations: asObligations(valueOf(facts, keys.deferredTaxObligations)),
    fractionalInterestRecapture: asRecapture(valueOf(facts, keys.fractionalInterestRecapture)),
    section409AInterest: asAmount(valueOf(facts, keys.section409AInterest)),
    section457A: asSection457A(valueOf(facts, keys.section457A)),
    excessBenefits: asAmount(valueOf(facts, keys.excessBenefits)),
    expatriatedStockCompensation: asAmount(valueOf(facts, keys.expatriatedStockCompensation)),
    nonresidentIncome: asIncomeItems(valueOf(facts, keys.nonresidentIncome)),
    childcareFacilityRecapture: asAmount(valueOf(facts, keys.childcareFacilityRecapture)),
    otherTaxes: asOtherTaxes(valueOf(facts, keys.otherTaxes)),
  };
}
