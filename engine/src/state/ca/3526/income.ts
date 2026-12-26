/*
 * FTB 3526 line 4a and the Who Must File exception's income tests, in
 * California amounts. ca-3526-inst-2025::sec::line-4a::b01: "income (not
 * derived in the ordinary course of a trade or business) from interest,
 * dividends, annuities, and royalties ... investment income reported to you on
 * Schedules K-1 (100S, 541, 565, or 568), and net investment income from an
 * estate or trust."
 */

import {
  CA_MISC_DEDUCTION_KEYS,
  caScheduleCaAdditionKey,
  form6781AmountFactKeys,
  isDividendFactKey,
  isInterestFactKey,
  isTradeFact,
  readInstallmentSaleFacts,
  rentalsOnReturn,
  type RentalFactValue,
} from "../../../facts/index.js";
import type { TaxFactRow } from "../../../facts/rows.js";
import {
  k1ItemsWithRoute,
  receivedOnReturn,
  type Receipt,
} from "../../../federal/passThrough/receipts.js";
import { spousePropertiesOnReturn } from "../../../federal/rentals/passive.js";
import { netIncomeOrLoss, rentalDepreciationGap } from "../../../federal/schedule-e/lines.js";
import { roundDollars, sum } from "../../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  num,
  sumInvestmentBox,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { interestAdjustments } from "../schedule-ca/statedAdjustments.js";

/* An amount, or the keys it waits on, or why the engine cannot figure it. */
export interface Figured {
  amount?: number;
  waitsOn: string[];
  gap?: string;
}

const known = (amount: number): Figured => ({ amount, waitsOn: [] });

/* A trust's box 5 other portfolio income: the part of Schedule E Part III that is investment income. */
const TRUST_PORTFOLIO_TYPE = "other_portfolio_income";

/* What the K-1s send to one route, as a Figured amount; a filter keeps some item types. */
function fromReceipt(receipt: Receipt, keep: (type: string) => boolean = () => true): Figured {
  if (receipt.kind === "unsupported") return { waitsOn: [], gap: receipt.reason };
  if (receipt.kind === "waiting") return { waitsOn: receipt.factKeys };
  const amounts = receipt.items
    .filter(({ item }) => keep(item.type))
    .map(({ item }) => item.amount ?? 0);
  return known(sum(...amounts));
}

/* Each Figured part added: the first gap wins, then any wait. */
export function addFigured(...parts: Figured[]): Figured {
  const gap = parts.find((part) => part.gap !== undefined)?.gap;
  if (gap !== undefined) return { waitsOn: [], gap };
  const waitsOn = parts.flatMap((part) => part.waitsOn);
  if (waitsOn.length > 0 || parts.some((part) => part.amount === undefined)) return { waitsOn };
  return known(sum(...parts.map((part) => part.amount)));
}

/* The royalty properties of this return (Schedule E Part I, type 6). */
function royaltyProperties(inputs: ResolverInputs) {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  return rentalsOnReturn(inputs.facts, joint).properties.filter(
    ({ value }) => value.propertyType === "royalties",
  );
}

/*
 * Portfolio royalties are property held for investment
 * (ca-3526-inst-2025::sec::line-1::b03: "Portfolio income includes income ...
 * from interest, dividends, annuities, royalties"). A royalty from a trade or
 * business (passive or nonpassive) is not; the royalty waits on its answer.
 */
function royaltyIncome(property: { key: string; value: RentalFactValue }): Figured {
  const activity = property.value.royaltyActivity;
  if (activity === undefined) return { waitsOn: [property.key] };
  if (activity !== "portfolio") return known(0);
  return known(sum(roundDollars(property.value.royaltiesReceived)));
}

/*
 * Line 5: the Schedule E expenses of a portfolio royalty (line 20, depletion
 * included) are "allowed deductions ... directly connected with the production
 * of investment income" (ca-3526-inst-2025::sec::line-5::b01, ::b02: "a form or
 * schedule other than federal Schedule A").
 */
function royaltyExpenses(property: { key: string; value: RentalFactValue }): Figured {
  const value = property.value;
  if (value.royaltyActivity === undefined) return { waitsOn: [property.key] };
  if (value.royaltyActivity !== "portfolio") return known(0);
  const gap = rentalDepreciationGap(value);
  if (gap !== undefined) return { waitsOn: [], gap };
  const net = netIncomeOrLoss(value);
  if (net === undefined) return { waitsOn: [property.key] };
  const income = sum(roundDollars(value.rentsReceived), roundDollars(value.royaltiesReceived));
  return known(income - net);
}

export const portfolioRoyalties = (inputs: ResolverInputs): Figured =>
  addFigured(known(0), ...royaltyProperties(inputs).map(royaltyIncome));

export const portfolioRoyaltyExpenses = (inputs: ResolverInputs): Figured =>
  addFigured(known(0), ...royaltyProperties(inputs).map(royaltyExpenses));

/*
 * The Schedule CA (540) line 2 differences the taxpayer states: column B, U.S.
 * obligations other than 1099-INT box 3 (a K-1's Treasury interest); column C,
 * the interest California taxes and federal law does not (another state's
 * bonds, ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b03). The
 * 1099-INT box 3 interest is left out of line 4a from the start. Column C
 * waits for its answer on a return with tax-exempt interest.
 */
function statedInterestDifference(inputs: ResolverInputs): Figured {
  const { caExemptInterestWaits, caStatedAmounts: stated } = interestAdjustments(inputs);
  if (caExemptInterestWaits) return { waitsOn: [caScheduleCaAdditionKey("2b")] };
  return known(sum(stated.additions["2b"]) - sum(stated.subtractions["2b"]));
}

/*
 * Line 4a: Form 1099-INT box 1 and Form 1099-DIV box 1a (California has no
 * qualified-dividend split), the interest, ordinary dividends and trust
 * portfolio income the K-1s send to the return, portfolio royalties, and the
 * stated California interest differences.
 */
export function californiaGrossInvestmentIncome(inputs: ResolverInputs): Figured {
  return addFigured(
    known(sumInvestmentBox(inputs, "box1", isInterestFactKey)),
    known(sumInvestmentBox(inputs, "box1a", isDividendFactKey)),
    fromReceipt(receivedOnReturn(inputs, "interest_list")),
    fromReceipt(receivedOnReturn(inputs, "dividend_list")),
    fromReceipt(
      receivedOnReturn(inputs, "schedule_e_part_iii"),
      (type) => type === TRUST_PORTFOLIO_TYPE,
    ),
    portfolioRoyalties(inputs),
    statedInterestDifference(inputs),
  );
}

/* A K-1 sends a capital gain or trust portfolio income: investment income other than interest or dividends. */
function k1OtherInvestmentIncome(inputs: ResolverInputs): boolean {
  const gains = [
    ...k1ItemsWithRoute(inputs, "schedule_d_line_5"),
    ...k1ItemsWithRoute(inputs, "schedule_d_line_12"),
    ...k1ItemsWithRoute(inputs, "schedule_e_part_iii").filter(
      (item) => item.type === TRUST_PORTFOLIO_TYPE,
    ),
  ];
  return gains.some((item) => (item.amount ?? 0) !== 0);
}

/* A royalty that is, or may be, portfolio income. */
function hasPortfolioRoyalty(inputs: ResolverInputs): boolean {
  return royaltyProperties(inputs).some(
    ({ value }) => value.royaltyActivity === undefined || value.royaltyActivity === "portfolio",
  );
}

/*
 * The exception's first bullet: "Your only investment income was from interest
 * or dividends" (ca-3526-inst-2025::sec::b-who-must-file::b01). A sale of
 * investment property, a capital gain distribution (1099-DIV box 2a), a
 * section 1256 contract or straddle (Form 6781), a capital asset installment
 * sale, a K-1's capital gain or trust portfolio income, and a portfolio royalty
 * each break it.
 */
export function onlyInterestOrDividendIncome(inputs: ResolverInputs): boolean {
  const trades = factsInCategory(inputs, "investment_income").filter((row) =>
    isTradeFact(row as TaxFactRow),
  );
  const installmentSale = readInstallmentSaleFacts(inputs.facts).sales.some(
    ({ value }) => value.use === "capital_asset",
  );
  return (
    trades.length === 0 &&
    sumInvestmentBox(inputs, "box2a", isDividendFactKey) === 0 &&
    form6781AmountFactKeys(inputs.facts).length === 0 &&
    !installmentSale &&
    !k1OtherInvestmentIncome(inputs) &&
    !hasPortfolioRoyalty(inputs)
  );
}

/*
 * The exception's second bullet: "no other deductible expenses connected with
 * the production of interest or dividends". California still deducts
 * investment fees (Schedule CA (540) Part II line 21), which federal law does not.
 */
export function hasOtherInvestmentExpenses(
  inputs: ResolverInputs,
  investmentExpenses: number | undefined,
): boolean {
  const fees = num(inputs, CA_MISC_DEDUCTION_KEYS.investmentFees) ?? 0;
  return investmentExpenses !== 0 || fees > 0;
}
