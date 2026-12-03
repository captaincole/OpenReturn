/*
 * A Schedule C business of trading in financial instruments or commodities
 * (the business fact's tradesFinancialInstruments). Its income is net
 * investment income: section 1411(c)(2)(B) names "a trade or business of
 * trading in financial instruments or commodities" (usc-26-2025::sec::s1411::c-2),
 * and line 4b takes out only a nonpassive business that "isn't engaged in a
 * trade or business of trading financial instruments or commodities"
 * (irs-8960-inst-2025::sec::line-4b-adjustment-for-net-income-or-loss::b01).
 * Its expenses are deducted on Schedule C and may reduce NII on line 10 "to
 * the extent the expenses aren't used to reduce the trader's self-employment
 * income" (::special-rule-for-traders-in-financial::b01, ::b02).
 */

import { businessesOnReturn } from "../../facts/index.js";
import { sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { homeOfficeExpenses, netProfit, totalExpenses } from "../schedule-c/lines.js";
import type { SelfEmployedPerson } from "../schedule-se/filingInfo.js";

export interface TradingBusiness {
  key: string;
  owner: "taxpayer" | "spouse";
  /* Schedule C line 31; undefined while it waits. */
  netProfit?: number;
  /* Lines 28 and 30: the trading business's expenses; undefined while one waits. */
  expenses?: number;
}

/* The trading businesses on this return with line G "Yes" (a passive one stays on line 4a whole). */
export function tradingBusinessesOf(inputs: ResolverInputs, joint: boolean): TradingBusiness[] {
  const { businesses } = businessesOnReturn(inputs.facts, joint);
  const onReturn = businesses.map(({ value }) => value);
  return businesses
    .filter(({ value }) => value.tradesFinancialInstruments === true)
    .filter(({ value }) => value.materiallyParticipated === true)
    .map(({ key, value }) => {
      const line28 = totalExpenses(value);
      const line30 =
        value.homeOffice || value.homeOfficeActual ? homeOfficeExpenses(value, onReturn) : 0;
      return {
        key,
        owner: value.owner ?? "taxpayer",
        netProfit: netProfit(value, onReturn),
        expenses: line28 === undefined || line30 === undefined ? undefined : sum(line28, line30),
      };
    });
}

/*
 * Line 4b: the trading businesses' profit, which stays in NII while line 4b
 * takes out the rest of Schedule 1 line 3. A loss is taken out with the rest
 * (the engine's Schedule SE counts it), and line 10 deducts what the
 * worksheet allows. Undefined while a trading business's line 31 waits.
 */
export function tradingProfit(traders: TradingBusiness[]): number | undefined {
  if (traders.some((trader) => trader.netProfit === undefined)) return undefined;
  return sum(...traders.map((trader) => Math.max(0, trader.netProfit ?? 0)));
}

/*
 * The Line 10 Worksheet for Traders in Financial Instruments That Maintain
 * More Than One Trade or Business, for one person
 * (irs-8960-inst-2025::sec::line-10-worksheet-for-traders-in-financial-instruments-that-maintain-more-than-one-trade-or::b01):
 * 1. Schedule SE line 3; 2(a) zero or more: no deduction; 2(b) the trading
 * expenses; 3. line 1 + line 2(b); 3(a) zero or less: the expenses; 3(b)
 * otherwise line 1 as a positive number. With trading as the only business,
 * line 1 is the trading loss and the result is that loss: "If your only
 * business is trading ..., you may use any net loss amount on your Schedule C
 * ... as a deduction on line 10" (::line-10-additional-modifications::b01).
 */
function worksheetAmount(line1: number, expenses: number): number {
  if (line1 >= 0) return 0;
  const line3 = line1 + expenses;
  return line3 <= 0 ? expenses : 0 - line1;
}

/*
 * Line 10, the traders' part: the worksheet for each person with a trading
 * business at a loss. 0 with none; undefined while a trading business or the
 * person's Schedule SE line 3 waits.
 */
export function tradersLine10(
  traders: TradingBusiness[],
  people: SelfEmployedPerson[],
): number | undefined {
  const losing = traders.filter((trader) => (trader.netProfit ?? 0) < 0);
  if (traders.some((trader) => trader.netProfit === undefined)) return undefined;
  if (losing.some((trader) => trader.expenses === undefined)) return undefined;
  const owners = [...new Set(losing.map((trader) => trader.owner))];
  const amounts = owners.map((owner) => {
    const line1 = people.find((person) => person.owner === owner)?.line3;
    if (line1 === undefined) return undefined;
    const expenses = sum(
      ...losing.filter((trader) => trader.owner === owner).map((trader) => trader.expenses),
    );
    return worksheetAmount(line1, expenses);
  });
  return amounts.some((amount) => amount === undefined) ? undefined : sum(...amounts);
}
