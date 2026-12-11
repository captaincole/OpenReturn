/*
 * Schedule I, the summary of the shareholder's income from the corporation,
 * "in U.S. dollars" (irs-5471-inst-2025::sec::schedule-i::b01). It prints for
 * a Category 4, 5a or 5b filer, for the filer named at the top of page 1.
 * Lines 1a and 9 are a domestic corporation's and stay blank for an
 * individual (::line-1a::b01, ::line-9::b01); line 3 is reserved and has no field.
 */

import type { ForeignCorporationShareholderIncome } from "../../facts/index.js";
import { sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { boycottOnCopy, type BoycottSubpartF } from "./boycottIncome.js";
import {
  amountAfterYes,
  amountOf,
  completedCopy,
  noBox,
  yesBox,
  type Bindings,
  type Fn,
} from "./copy.js";
import type { Form5471Copy } from "./corporations.js";
import { filerName, filerSsn } from "./printed.js";

type Income = ForeignCorporationShareholderIncome;

const scheduleIOf = (info: Parameters<Fn>[1]) => completedCopy(info, "scheduleI", ["schedule_i"]);

/*
 * Item H shareholders on a Category 4, 5a, or 5b filing each need a separate
 * Schedule I ("A separate Schedule I must be filed for each person described
 * in Category 4, 5a, or 5b", irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b01),
 * which the engine does not print (5471-F6).
 */
function itemHShareholderGap(copy: Form5471Copy): Unsupported | undefined {
  const named = (copy.fact.otherFilers ?? []).find((person) => person.shareholder === true);
  return named === undefined
    ? undefined
    : unsupported(
        `Form 5471 for ${copy.fact.name} lists shareholder ${named.name} in item H; a separate Schedule I must be filed for each Category 4, 5a, or 5b shareholder listed in item H (irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b01), which the engine does not print.`,
      );
}

/*
 * Line 1h: the stated other subpart F income (Worksheet A line 67 without the
 * boycott income) plus the copy's CFC boycott income from Schedule C (Form
 * 5713) (boycottIncome.ts, decision 5471-3). Blank while the boycott income
 * waits; its gap when it is one.
 */
function otherSubpartF(copy: Form5471Copy, placed: BoycottSubpartF | undefined) {
  const boycott = boycottOnCopy(placed, copy.slug);
  if (typeof boycott !== "number") return boycott;
  const stated = amountOf(copy.fact.shareholderIncome?.otherSubpartFIncome);
  return boycott === 0 ? stated : sum(stated, boycott);
}

const fromIncome =
  (pick: (income: Income) => unknown): Fn =>
  (_, info) => {
    const income = scheduleIOf(info)?.fact.shareholderIncome;
    return income === undefined ? undefined : (pick(income) as never);
  };

/* The amount lines, by field stem: each is the stated result (Worksheet A, Worksheet B, or the line's own rule). */
const AMOUNT_LINES: ReadonlyArray<[string, keyof Income]> = [
  ["1b_section_245a_hybrid_dividends", "hybridDividendSubpartF"],
  ["1c_tiered_extraordinary_disposition", "tieredExtraordinaryDisposition"],
  ["1d_tiered_extraordinary_reduction", "tieredExtraordinaryReduction"],
  ["1e_foreign_personal_holding_income", "foreignPersonalHoldingCompanyIncome"],
  ["1f_foreign_base_sales_income", "foreignBaseCompanySalesIncome"],
  ["1g_foreign_base_services_income", "foreignBaseCompanyServicesIncome"],
  ["1h_other_subpart_f_income", "otherSubpartFIncome"],
  ["2_earnings_invested_us_property", "section956Amount"],
  ["4_factoring_income", "factoringIncome"],
  ["5a_section_245a_eligible_dividends", "section245AEligibleDividends"],
  ["5b_extraordinary_disposition_amounts", "extraordinaryDispositionDividends"],
  ["5c_extraordinary_reduction_amounts", "extraordinaryReductionDividends"],
  ["5d_section_245a_e_dividends", "section245AeDividends"],
  ["5e_other_dividends", "otherDividends"],
];

const YES_NO_LINES: ReadonlyArray<[string, keyof Income]> = [
  ["7a_income_blocked", "incomeBlocked"],
  ["7b_income_unblocked", "incomeUnblocked"],
  ["8a_ed_account", "hasExtraordinaryDispositionAccount"],
];

function lineBindings(): Bindings {
  const out: Record<string, Fn> = {};
  for (const [stem, line] of AMOUNT_LINES) {
    out[`5.schedule_i.${stem}`] =
      line === "otherSubpartFIncome"
        ? (_, info) => {
            const copy = scheduleIOf(info);
            if (copy?.fact.shareholderIncome === undefined) return undefined;
            return otherSubpartF(copy, info.form5471BoycottSubpartF) as never;
          }
        : fromIncome((income) => amountOf(income[line] as number | undefined));
  }
  for (const [stem, line] of YES_NO_LINES) {
    out[`5.schedule_i.${stem}_yes`] = fromIncome((income) => yesBox(income[line] as boolean));
    out[`5.schedule_i.${stem}_no`] = fromIncome((income) => noBox(income[line] as boolean));
  }
  return out as Bindings;
}

/* Line 8b: "If 'Yes' is checked on line 8a, enter ... the extraordinary disposition account balance" (::line-8b::b01). */
const shareholderAccount = (income: Income, pick: "beginning" | "end") =>
  amountAfterYes(income.hasExtraordinaryDispositionAccount, income.shareholderEdAccount?.[pick]);

/* Line 6: separate Schedule P's section 986(c) gain, or the stated one when Schedule P does not file (scheduleILine6.ts). */
const line6: Fn = (_, info) => {
  const copy = scheduleIOf(info);
  if (copy?.fact.shareholderIncome === undefined) return undefined;
  return info.form5471ScheduleILine6?.[copy.slug]?.amount as never;
};

export const incomeBindings: Bindings = {
  "5.schedule_i.us_shareholder_name": (_, info) => {
    const copy = scheduleIOf(info);
    if (copy === undefined) return undefined;
    return (itemHShareholderGap(copy) ?? filerName(copy, info)) as never;
  },
  "5.schedule_i.us_shareholder_identifying_number": (_, info) => {
    const copy = scheduleIOf(info);
    if (copy === undefined) return undefined;
    return (itemHShareholderGap(copy) ?? filerSsn(copy, info)) as never;
  },
  "5.schedule_i.1a_section_964e4_dividend_income": () => undefined,
  ...lineBindings(),
  "5.schedule_i.6_exchange_gain_loss_ptep": line6,
  "5.schedule_i.8b_shareholder_ed_balance_beginning": fromIncome((income) =>
    shareholderAccount(income, "beginning"),
  ),
  "5.schedule_i.8b_shareholder_ed_balance_end": fromIncome((income) =>
    shareholderAccount(income, "end"),
  ),
  // Line 8c: the CFC's total account balance for all U.S. shareholders (::line-8c::b01).
  "5.schedule_i.8c_aggregate_ed_balance_beginning": fromIncome((income) =>
    amountOf(income.aggregateEdAccount?.beginning),
  ),
  "5.schedule_i.8c_aggregate_ed_balance_end": fromIncome((income) =>
    amountOf(income.aggregateEdAccount?.end),
  ),
  "5.schedule_i.9_hybrid_deduction_accounts_sum": () => undefined,
};
