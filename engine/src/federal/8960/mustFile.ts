import {
  CAPITAL_LOSS_CARRYOVER_KEYS,
  GAMBLING_KEYS,
  businessesOnReturn,
  farmsOnReturn,
  form1099KeysOnForm8919,
  form6781AmountFactKeys,
  getGamblingWinningsFacts,
  getGovernmentPaymentsFacts,
  getLtcBenefitsFacts,
  getPficFundFacts,
  getSection1256Facts,
  isDividendFactKey,
  isHsaDistributionFactKey,
  isInterestFactKey,
  isMiscIncomeFactKey,
  isRetirementDistributionFactKey,
  isSocialSecurityFactKey,
  readBusinessPropertySaleFacts,
  statutoryEmployeeW2Rows,
  straddleGainUpperBound,
  type RetirementDistributionFactValue,
  type SocialSecurityFactValue,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import {
  factsInCategory,
  num,
  sumInvestmentBox,
  sumW2Box,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { resolve4137Info } from "../4137/resolveInfo.js";
import { activityOf } from "../4797/activities.js";
import { form4797GainUpperBound } from "../4797/upperBound.js";
import { form5471IncomeUpperBound } from "../5471/receivers.js";
import { icDiscBoycottDividendUpperBound } from "../5713-schedule-c/income.js";
import { withDeclinedWorkOpportunityBusinesses } from "../5884/declined.js";
import { form6252TotalsOf } from "../6252/resolveInfo.js";
import { form6252IncomeUpperBound, hasInvestmentInstallmentSale } from "../6252/upperBound.js";
import { line1Row } from "../6781/lines.js";
import { form8621IncomeUpperBound, form8621Totals } from "../8621/totals.js";
import { form8814IncomeUpperBound } from "../8814/children.js";
import { form8824GainUpperBound, form8824HasInvestmentIncome } from "../8824/upperBound.js";
import { form8992IncomeUpperBound } from "../8992/receivers.js";
import {
  passThroughHasInvestmentIncome,
  passThroughIncomeUpperBound,
} from "../passThrough/items.js";
import { k1ItemsWithRoute } from "../passThrough/receipts.js";
import { netProfit, netReceipts, tentativeProfit } from "../schedule-c/lines.js";
import { farmIncomeUpperBound } from "../schedule-f/lines.js";
import type { Form8960FilingInfo } from "./filingInfo.js";
import { installmentSalesWithoutTradeOrBusinessAnswer } from "./line5b.js";
import { rentalsWithoutTradeOrBusinessAnswer } from "./lines.js";
import {
  farmRentalsIncomeUpperBound,
  hasOtherRentIncome,
  hasRentalInvestmentIncome,
  rentalIncomeUpperBound,
  scheduleOneStatedIncomeUpperBound,
} from "./otherIncome.js";
import { otherPay, withPossibleBenefits } from "./otherPay.js";
import { pficMagiUpperBound } from "./pficMagi.js";
import { tradingBusinessesOf, type TradingBusiness } from "./traders.js";

/* Line 4b's rental answers, and line 5b's Form 6252 business sale answers (worksheet line 2(d)). */
export function tradeOrBusinessAnswersMissing(
  inputs: ResolverInputs,
  rentalProperties: Form8960FilingInfo["rentalProperties"],
): string[] {
  return [
    ...rentalsWithoutTradeOrBusinessAnswer(rentalProperties ?? []),
    ...installmentSalesWithoutTradeOrBusinessAnswer(form6252TotalsOf(inputs)?.forms ?? []),
  ];
}

type BoxedTrade = ResolverInputs["trades"]["boxed"][number];

/* The sales' net gain at least 0, a sale with no basis yet counted at a basis of $0. */
const tradeGainOf = (trades: ReadonlyArray<BoxedTrade>): number =>
  atLeast(
    0,
    sum(
      ...trades.map(({ trade, basis }) =>
        sum(trade.proceeds, -(basis ?? 0), trade.adjustmentAmount),
      ),
    ),
  );

/*
 * How much the sales whose basis is still missing can add to the bound: a
 * basis of $0 is the most they add. Form 8949 asks for each basis and the
 * sale waits (federal/8949/partitionTrades.ts); Who Must File waits too while
 * this amount decides it (resolveInfo.ts).
 */
export function missingBasisGain(inputs: ResolverInputs): number {
  const known = inputs.trades.boxed.filter(({ basis }) => basis !== undefined);
  return tradeGainOf(inputs.trades.boxed) - tradeGainOf(known);
}

/* 1040 line 6b: at most 85% of social security benefits is taxable. */
const MAX_TAXABLE_SOCIAL_SECURITY = 0.85;

/*
 * An upper bound on MAGI from the income facts, for Form 8960's Who Must File
 * (irs-8960-inst-2025::sec::who-must-file::b01). It adds every income item and
 * subtracts no adjustment (the SE tax deduction, HSA, IRA), and it counts a
 * business at line 29 (or line 3 plus line 6 while line 29 is open) and a sale
 * at proceeds less known basis (missingBasisGain). So it can start a Form 8960
 * whose MAGI is not over the threshold, which then leaves the return when its
 * line 15 is 0 (filesOnlyWithAmountOn, bindings.ts). For the separate low-income
 * question, see withPossibleBenefits. Schedule E Part I rents and royalties,
 * Form 4835 farm rentals and the stated Schedule 1 income are in otherIncome.ts.
 * MANUAL EDIT: a K-1's income items count at their amounts above 0
 * (passThrough/items.ts).
 */
export function magiUpperBound(inputs: ResolverInputs, joint: boolean): number {
  const { businesses } = businessesOnReturn(inputs.facts, joint);
  const retirement = inputs.facts.filter(
    (fact) => fact.category === "retirement" && isRetirementDistributionFactKey(fact.key),
  );
  const socialSecurity = inputs.facts.filter(
    (fact) => fact.category === "retirement" && isSocialSecurityFactKey(fact.key),
  );
  // A 1099-MISC named by a Form 8919 firm is already in line 1g.
  const onForm8919 = form1099KeysOnForm8919(inputs.facts);
  const misc = factsInCategory(inputs, "other").filter(
    (row) => isMiscIncomeFactKey(row.key) && !onForm8919.has(row.key),
  );
  // Taxable HSA and MSA distributions reach AGI through Schedule 1 lines 8f and 8e (Forms 8889, 8853).
  const hsaDistributions = inputs.facts.filter((fact) => isHsaDistributionFactKey(fact.key));
  // Form 6781 Part I reaches line 7a through Schedule D lines 4 and 11.
  const section1256Gain = sum(
    ...getSection1256Facts(inputs.facts).map((fact) => line1Row(fact).amount),
  );
  // A CFC's Schedule I / Schedule P income reaches AGI through Schedule 1 lines 8n and 8z (Form 5471).
  const form5471Bound = form5471IncomeUpperBound(inputs);
  if (!Number.isFinite(form5471Bound)) return Infinity;
  // A statutory employee's W-2 box 1 is its Schedule C's line 1, counted with the businesses below.
  const statutoryWages = statutoryEmployeeW2Rows(inputs.facts).map(({ value }) => value.box1);
  const pay = otherPay(inputs);
  const income = sum(
    sumW2Box(inputs, "box1"),
    pay.additional,
    -sum(...statutoryWages),
    // Unreported, allocated and noncash tips reach line 1z through 1040 line 1c.
    resolve4137Info(inputs).tipIncomeNotOnLine1a,
    sumInvestmentBox(inputs, "box1", isInterestFactKey),
    sumInvestmentBox(inputs, "box3", isInterestFactKey),
    sumInvestmentBox(inputs, "box1a", isDividendFactKey),
    sumInvestmentBox(inputs, "box2a", isDividendFactKey),
    tradeGainOf(inputs.trades.boxed),
    atLeast(0, section1256Gain),
    // Form 6781 Part II gains reach line 7a the same way.
    straddleGainUpperBound(inputs.facts),
    // Form 4797 reaches 1040 line 7a and Schedule 1 line 4.
    form4797GainUpperBound(inputs.facts),
    // Form 6252 reaches 1040 line 7a (Schedule D) and Schedule 1 line 4 (Form 4797).
    form6252IncomeUpperBound(inputs.facts),
    // Form 8824 reaches them through Schedule D lines 4 and 11 and Form 4797 lines 5 and 16.
    form8824GainUpperBound(inputs.facts),
    ...businesses.map(({ value }) =>
      atLeast(0, tentativeProfit(value) ?? sum(netReceipts(value), value.otherIncome)),
    ),
    // Schedule E Part I reaches AGI through Schedule 1 line 5.
    rentalIncomeUpperBound(inputs, joint),
    // Form 4835 reaches it through Schedule E line 40.
    farmRentalsIncomeUpperBound(inputs, joint),
    // Schedule 1 lines 1, 2a, 8c, 8g to 8m, 8q, 8r, 8t to 8v and 8z.
    scheduleOneStatedIncomeUpperBound(inputs),
    // MANUAL EDIT: a farm reaches AGI through Schedule 1 line 6.
    ...farmsOnReturn(inputs.facts, joint).farms.map(({ value }) => farmIncomeUpperBound(value)),
    ...getGamblingWinningsFacts(inputs.facts).map((w2g) => w2g.box1),
    num(inputs, GAMBLING_KEYS.winningsNotOnW2G),
    // Unemployment compensation reaches AGI through Schedule 1 line 7.
    ...getGovernmentPaymentsFacts(inputs.facts).map((form) => form.box1),
    ...misc.map((row) => (row.value as Record<string, unknown>).box3),
    ...retirement.map(({ value }) => {
      const distribution = value as RetirementDistributionFactValue;
      return distribution.box2a ?? distribution.box1;
    }),
    ...hsaDistributions.map(({ value }) => (value as { box1?: unknown }).box1),
    // Form 8853 line 26 (Schedule 1 line 8e) is at most the per diem payments of 1099-LTC boxes 1 and 2.
    ...getLtcBenefitsFacts(inputs.facts)
      .filter(({ value }) => value.box3 === "per_diem")
      .flatMap(({ value }) => [value.box1, value.box2]),
    ...socialSecurity.map(({ value }) =>
      atLeast(0, (value as SocialSecurityFactValue).box5 * MAX_TAXABLE_SOCIAL_SECURITY),
    ),
    // A child's interest and dividends on Form 8814 (irs-8814-inst-2025::sec::parents-who-don-t-file-a-joint-return::b06).
    form8814IncomeUpperBound(inputs),
    // A PFIC's income reaches AGI through Schedule 1 line 8z, Schedule D line 11 and line 3b (Form 8621).
    form8621IncomeUpperBound(inputs),
    // The MAGI Worksheet line 3 adds a fund's excess distributions not in AGI and a QEF's distributions.
    pficMagiUpperBound(form8621Totals(inputs)?.funds ?? []),
    // A CFC's Schedule I / Schedule P income reaches AGI through Schedule 1 lines 8n and 8z (Form 5471).
    form5471Bound,
    // An IC-DISC's boycott income reaches line 3b as a dividend (Schedule C (Form 5713) line 4).
    icDiscBoycottDividendUpperBound(inputs),
    // A GILTI inclusion reaches AGI through Schedule 1 line 8o (Form 8992).
    form8992IncomeUpperBound(inputs),
    passThroughIncomeUpperBound(inputs.facts),
    // A positive beneficiary's adjustment increases MAGI (irs-8960-inst-2025::sec::line-13-modified-adjusted-gross-income-magi::b03).
    ...k1ItemsWithRoute(inputs, "form_8960_line_7").map((item) => atLeast(0, item.amount ?? 0)),
  );
  return withPossibleBenefits(income, pay);
}

/*
 * Line 4b: a Schedule C business with line G "Yes" is nonpassive, so its income comes out.
 * Who Must File asks for investment income: an interest, dividend or sale fact
 * (category investment_income) or any Form 8949 row (a home sale's taxable
 * gain is NII; the excluded gain "isn't included in NII",
 * irs-8960-inst-2025::sec::line-4b-adjustment-for-net-income-or-loss::b03), a capital loss carried over from last year
 * (it reaches line 5a through 1040 line 7a), a child's income on Form 8814, a
 * section 1256 contract (Form 6781, the same way), a PFIC fund (Form 8621), a K-1's portfolio income,
 * passive activity income (a trust's boxes 6 to 8, any K-1 rental) or net
 * investment income adjustment, a Schedule E Part I rental or royalty that its
 * answers do not take out, a Form 4835 farm rental or rent of personal property
 * (otherIncome.ts), a business without line G "Yes" (passive), or
 * a Form 4797 sale that no business with line G "Yes" made (line 5b keeps it in),
 * an installment sale on Form 6252 (6252/upperBound.ts), or a Form 8824
 * exchange or Part IV sale the same way as a Form 4797 sale.
 * This gate is stricter than who-must-file::b01, which states the MAGI test
 * alone: without investment income the tax is $0, and the gate keeps a $0
 * Form 8960 off high-wage returns. A person decides whether to drop it.
 * Line 4b takes out each business with line G "Yes", not Schedule 1 line 3 as a
 * whole: a passive business with a profit and no prior year loss has a line 31
 * that reaches line 3 (schedule-c-F2) and stays in NII, so line 4b takes out
 * line 3 less the passive businesses' line 31 (passiveScheduleCProfit).
 * The keys of the businesses with "Yes" and a capital loss carried in go to line 5b.
 * A business of trading in financial instruments is a section 1411 trade or
 * business (traders.ts): a sign, and its Form 4797 sales stay in NII.
 */
export function investmentSignals(
  inputs: ResolverInputs,
  joint: boolean,
): {
  scheduleCNonpassive: boolean;
  passiveScheduleCProfit: number | undefined;
  hasInvestment: boolean;
  nonpassiveBusinessKeys: string[];
  capitalLossCarriedIn: boolean;
  tradingBusinesses: TradingBusiness[];
} {
  const { businesses } = businessesOnReturn(inputs.facts, joint);
  const allNonpassive =
    businesses.length > 0 && businesses.every(({ value }) => value.materiallyParticipated === true);
  const nonpassiveBusinessKeys = businesses
    .filter(({ value }) => value.materiallyParticipated === true)
    .filter(({ value }) => value.tradesFinancialInstruments !== true)
    .map(({ key }) => key);
  const trading = businesses.some(({ value }) => value.tradesFinancialInstruments === true);
  const carryover = Object.values(CAPITAL_LOSS_CARRYOVER_KEYS).some(
    (key) => (num(inputs, key) ?? 0) > 0,
  );
  const investmentSale = readBusinessPropertySaleFacts(inputs.facts).sales.some(
    ({ value }) => !nonpassiveBusinessKeys.includes(activityOf(value) ?? ""),
  );
  const hasInvestment =
    inputs.facts.some((fact) => fact.category === "investment_income") ||
    // Every Form 8949 row, a home sale's from its own fact included (schedule-d/saleDocuments.ts): its column (h) reaches line 5a.
    inputs.trades.boxed.length > 0 ||
    form8814IncomeUpperBound(inputs) > 0 ||
    icDiscBoycottDividendUpperBound(inputs) > 0 ||
    carryover ||
    form6781AmountFactKeys(inputs.facts).length > 0 ||
    trading ||
    getPficFundFacts(inputs.facts).length > 0 ||
    passThroughHasInvestmentIncome(inputs.facts) ||
    hasRentalInvestmentIncome(inputs, joint) ||
    hasOtherRentIncome(inputs, joint) ||
    (businesses.length > 0 && !allNonpassive) ||
    // MANUAL EDIT: a farm without line E "Yes" is passive.
    farmsOnReturn(inputs.facts, joint).farms.some(
      ({ value }) => value.materiallyParticipated !== true,
    ) ||
    investmentSale ||
    hasInvestmentInstallmentSale(inputs.facts) ||
    form8824HasInvestmentIncome(inputs.facts, nonpassiveBusinessKeys);
  return {
    scheduleCNonpassive: businesses.some(({ value }) => value.materiallyParticipated === true),
    passiveScheduleCProfit: passiveScheduleCProfit(inputs, joint),
    hasInvestment,
    nonpassiveBusinessKeys,
    capitalLossCarriedIn: carryover,
    tradingBusinesses: tradingBusinessesOf(inputs, joint),
  };
}

/*
 * Line 4b (irs-8960-inst-2025::sec::line-4b-adjustment-for-net-income-or-loss::b01)
 * takes out "Net income or loss from a section 162 trade or business that's not
 * a passive activity". Schedule 1 line 3 adds every business's line 31, the
 * passive ones too, so this is the passive businesses' part of it: line 31 of
 * each business without line G "Yes" (the businesses Schedule 1 line 3 adds,
 * schedule-1/resolveInfo.ts). Undefined while one is blank; line 3 is blank then.
 */
function passiveScheduleCProfit(inputs: ResolverInputs, joint: boolean): number | undefined {
  const { businesses: raw } = businessesOnReturn(inputs.facts, joint);
  const businesses = withDeclinedWorkOpportunityBusinesses(raw, inputs, joint);
  const onReturn = businesses.map(({ value }) => value);
  const profits = onReturn
    .filter((business) => business.materiallyParticipated !== true)
    .map((business) => netProfit(business, onReturn));
  return profits.every((profit) => profit !== undefined) ? sum(...profits) : undefined;
}
