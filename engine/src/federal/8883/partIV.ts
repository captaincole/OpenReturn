/*
 * Form 8883 Part IV, General Information: "Both the old and the new target must
 * complete lines 4a through 8g" (irs-8883-inst-2025::sec::part-iv::b01), on
 * the original and on a supplemental statement (::supplemental-form-8883::b01).
 */

import type { Form8883Statement } from "./figures.js";
import type { Form8883FilingInfo } from "./filingInfo.js";

type AnyBinding = (form: unknown, info: Form8883FilingInfo) => unknown;
type Fact = Form8883Statement["fact"];
type PartI = (
  read: (statement: Form8883Statement, info: Form8883FilingInfo) => unknown,
) => AnyBinding;

export const yes = (answer: boolean | undefined) => (answer === true ? true : undefined);
export const no = (answer: boolean | undefined) => (answer === false ? true : undefined);

/* Line 4b prints the percent before the form's own "%": 80, or 33.5. */
export const percentText = (percent: number): string => String(percent);

/* A Yes and a No box for one answer. */
function yesNo(
  partI: PartI,
  prefix: string,
  answer: (fact: Fact) => boolean | undefined,
): Record<string, AnyBinding> {
  return {
    [`${prefix}_yes`]: partI(({ fact }) => yes(answer(fact))),
    [`${prefix}_no`]: partI(({ fact }) => no(answer(fact))),
  };
}

/* Lines 6 to 8g: each is a Yes or No answer of the fact; 8a's box after a No, 8g after a Yes to 8f. */
function questionBindings(partI: PartI): Record<string, AnyBinding> {
  return {
    ...yesNo(partI, "0.line.6_filer_affiliated_group", (fact) => fact.filerInAffiliatedGroup),
    ...yesNo(partI, "0.line.7_target_affiliated_group", (fact) => fact.targetInAffiliatedGroup),
    ...yesNo(
      partI,
      "0.line.8a_controlled_foreign_corp",
      (fact) => fact.controlledForeignCorporation,
    ),
    "0.line.8a_cfc_preceding_5_years": partI(({ fact }) =>
      fact.controlledForeignCorporation === false
        ? yes(fact.controlledForeignCorporationInPrecedingFiveYears)
        : undefined,
    ),
    ...yesNo(
      partI,
      "0.line.8b_foreign_corp_eci",
      (fact) => fact.effectivelyConnectedForeignCorporation,
    ),
    ...yesNo(partI, "0.line.8c_qualifying_foreign_target", (fact) => fact.qualifyingForeignTarget),
    ...yesNo(partI, "0.line.8d_electing_1504d_953d", (fact) => fact.electingUnder1504dOr953d),
    ...yesNo(partI, "0.line.8e_disc", (fact) => fact.domesticInternationalSalesCorporation),
    ...yesNo(partI, "0.line.8f_pfic", (fact) => fact.passiveForeignInvestmentCompany),
    // Line 8g: "If the answer to item 8f is 'Yes,' is the PFIC a pedigreed qualified electing fund?"
    ...yesNo(partI, "0.line.8g_pedigreed_qef", (fact) =>
      fact.passiveForeignInvestmentCompany ? fact.pedigreedQualifiedElectingFund : undefined,
    ),
  };
}

/*
 * Lines 4b and 5a to 5d. Line 5d is ADSP for the old target and AGUB for the
 * new target (::line-5d::b01 to ::b03); it is blank while a new target's stock
 * answers are missing, and Cade asks for the fact again.
 */
export function partIVBindings(partI: PartI): Record<string, AnyBinding> {
  return {
    "0.line.4b_i_pct_purchased_12_months": partI(({ fact }) =>
      percentText(fact.percentPurchasedInPeriod),
    ),
    "0.line.4b_ii_pct_purchased_acquisition_date": partI(({ fact }) =>
      percentText(fact.percentPurchasedOnAcquisitionDate),
    ),
    "0.line.5a_stock_price": partI(({ partIV }) => partIV?.line5a),
    "0.line.5b_acquisition_selling_costs": partI(({ partIV }) => partIV?.line5b),
    "0.line.5c_target_liabilities": partI(({ partIV }) => partIV?.line5c),
    "0.line.5d_agub_adsp": partI(({ partIV }) => partIV?.line5d),
    ...questionBindings(partI),
  };
}
