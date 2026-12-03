/*
 * Who Must File's income that no other helper of mustFile.ts counts: Schedule E
 * Part I rents and royalties and Form 4835 farm rentals (Schedule 1 line 5) and the stated Schedule 1 Part I
 * income (lines 1, 2a, 8c, 8g to 8m, 8q, 8r, 8t to 8v and 8z). Each reaches AGI,
 * and MAGI is AGI (irs-8960-inst-2025::sec::line-13-modified-adjusted-gross-income-magi::b01).
 */

import {
  getCanceledDebtFacts,
  getFarmRentalFacts,
  getForm1099CFacts,
  LAST_PRE_2019_AGREEMENT_DATE,
  OTHER_INCOME_KEYS,
  readOtherIncomeItems,
  RENTAL_KEYS,
  rentalOwnerOf,
  rentalsOnReturn,
  type RentalFactValue,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import { num, text, type ResolverInputs } from "../../resolverInputs.js";
import { farmRentalIncomeUpperBound } from "../4835/upperBound.js";
import { booleanFact, isPassiveActivity, selfRentalState } from "../rentals/passive.js";
import { stateRefundLine } from "../schedule-1/stateRefund.js";
import { netIncomeOrLoss } from "../schedule-e/lines.js";

/*
 * The Part I properties on this return. On a separate return a jointly owned
 * property counts whole: the fact holds no share, and the bound may overstate.
 */
function partIProperties(inputs: ResolverInputs, joint: boolean): RentalFactValue[] {
  return rentalsOnReturn(inputs.facts, true)
    .properties.map(({ value }) => value)
    .filter((value) => joint || rentalOwnerOf(value) !== "spouse");
}

/*
 * Line 21 before the at-risk rules, at least 0; the rents and royalties whole
 * while line 21 waits (personal-use days, a Form 4562 answer).
 */
function propertyIncomeUpperBound(value: RentalFactValue): number {
  const net = netIncomeOrLoss(value) ?? sum(value.rentsReceived, value.royaltiesReceived);
  return atLeast(0, net);
}

export function rentalIncomeUpperBound(inputs: ResolverInputs, joint: boolean): number {
  return sum(...partIProperties(inputs, joint).map(propertyIncomeUpperBound));
}

/* Schedule E line 40: each Form 4835 on this return; a spouse's farm only on a joint return. */
export function farmRentalsIncomeUpperBound(inputs: ResolverInputs, joint: boolean): number {
  const farms = getFarmRentalFacts(inputs.facts).filter(
    ({ value }) => joint || (value.owner ?? "taxpayer") !== "spouse",
  );
  return sum(...farms.map(({ value }) => farmRentalIncomeUpperBound(value)));
}

/*
 * A property whose income is not net investment income, known from its answers:
 * a nonpassive property that is a section 162 trade or business, which line 4b
 * takes out (irs-8960-inst-2025::sec::line-4b-adjustment-for-net-income-or-loss::b01),
 * or a passive self-rental's net income, treated as from a trade or business
 * (irs-8960-inst-2025::sec::special-rules-for-certain-rental-income::b02). These
 * are the tests of lines.ts nonpassiveRentalAdjustments.
 */
function excludedFromNii(value: RentalFactValue, professional: boolean | undefined): boolean {
  const passive = isPassiveActivity(value, professional);
  if (passive === false) return value.tradeOrBusiness === true;
  const selfRental = selfRentalState(value, netIncomeOrLoss(value)) === "recharacterized";
  return passive === true && selfRental && value.lesseeTradesFinancialInstruments !== true;
}

/*
 * Rents and royalties are net investment income (cfr-26-2025::sec::s1.1411-4::a,
 * (a)(1)(i)), and a rental is passive "regardless of whether you materially
 * participate" (irs-8960-inst-2025::sec::passive-activity::b01). Any Part I
 * property counts until its answers take it out, as a Schedule C business
 * without line G "Yes" does.
 */
export function hasRentalInvestmentIncome(inputs: ResolverInputs, joint: boolean): boolean {
  const professional = booleanFact(inputs.factByKey.get(RENTAL_KEYS.realEstateProfessional));
  return partIProperties(inputs, joint).some((value) => !excludedFromNii(value, professional));
}

/*
 * Rent that no Schedule E Part I property holds: a Form 4835 farm rental on
 * this return (a spouse's only on a joint return), which line 4a takes in and
 * no line 4b answer takes out, and the rental of personal property on
 * Schedule 1 line 8l (Form 8960 line 7, modifications.ts). Both are rents
 * (cfr-26-2025::sec::s1.1411-4::a).
 */
export function hasOtherRentIncome(inputs: ResolverInputs, joint: boolean): boolean {
  const farms = getFarmRentalFacts(inputs.facts).filter(
    ({ value }) => joint || (value.owner ?? "taxpayer") !== "spouse",
  );
  return farms.length > 0 || (num(inputs, OTHER_INCOME_KEYS.personalPropertyRental) ?? 0) > 0;
}

/*
 * Line 2a: alimony received counts unless the agreement is known to be after
 * 2018, or changed to exclude it (irs-1040-inst-2025::sec::lines-2a-and-2b::b01).
 */
function alimonyUpperBound(inputs: ResolverInputs): number | undefined {
  const date = text(inputs, OTHER_INCOME_KEYS.alimonyReceivedAgreementDate);
  const excludes = inputs.factByKey.get(OTHER_INCOME_KEYS.alimonyReceivedAgreementExcludes);
  if (date !== undefined && date > LAST_PRE_2019_AGREEMENT_DATE) return undefined;
  return excludes === true ? undefined : num(inputs, OTHER_INCOME_KEYS.alimonyReceived);
}

/*
 * Line 8c (and Schedules C, E and F for a business debt): every Form 1099-C
 * box 2, and the amount of each canceled debt with no form, before any exclusion.
 */
function canceledDebtUpperBound(inputs: ResolverInputs): number {
  const forms = getForm1099CFacts(inputs.facts);
  const withoutForm = getCanceledDebtFacts(inputs.facts).filter(
    ({ value }) => value.form1099CKey === undefined || !forms.has(value.form1099CKey),
  );
  return sum(
    ...[...forms.values()].map((form) => form.box2),
    ...withoutForm.map(({ value }) => value.amount),
  );
}

/* Line 1: the taxable refund once the worksheet figures it, else every Form 1099-G box 2. */
function stateRefundUpperBound(inputs: ResolverInputs): number | undefined {
  const refund = stateRefundLine(inputs);
  return refund.taxable ?? refund.refund;
}

/* The stated lines 8g to 8v; the parts of lines 8t and 8u in W-2 box 1 are in the wages already. */
const STATED_LINE_KEYS = [
  OTHER_INCOME_KEYS.alaskaPermanentFundDividends,
  OTHER_INCOME_KEYS.juryDutyPay,
  OTHER_INCOME_KEYS.prizesAndAwards,
  OTHER_INCOME_KEYS.hobbyIncome,
  OTHER_INCOME_KEYS.stockOptions,
  OTHER_INCOME_KEYS.personalPropertyRental,
  OTHER_INCOME_KEYS.olympicMedalsAndPrizes,
  OTHER_INCOME_KEYS.ableTaxableDistributions,
  OTHER_INCOME_KEYS.scholarshipsNotOnW2,
  OTHER_INCOME_KEYS.nonqualifiedPensionNotOnW2,
  OTHER_INCOME_KEYS.inmateWagesNotOnW2,
  OTHER_INCOME_KEYS.digitalAssetIncome,
];

/* Schedule 1 Part I income from the taxpayer's answers and Forms 1099-C and 1099-G box 2. */
export function scheduleOneStatedIncomeUpperBound(inputs: ResolverInputs): number {
  const otherItems = readOtherIncomeItems(inputs.factByKey.get(OTHER_INCOME_KEYS.otherItems));
  return sum(
    stateRefundUpperBound(inputs),
    alimonyUpperBound(inputs),
    canceledDebtUpperBound(inputs),
    ...STATED_LINE_KEYS.map((key) => atLeast(0, num(inputs, key))),
    // Line 8z: a treaty-exempt item is below 0 and lowers nothing here.
    ...(otherItems ?? []).map((item) => atLeast(0, item.amount)),
  );
}
