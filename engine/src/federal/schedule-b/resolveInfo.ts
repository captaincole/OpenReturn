/*
 * Schedule B's resolver: the payer lists of lines 1 and 5, Part III's answers,
 * and who must file. Moved out of filingInfoResolvers.ts, which re-exports it.
 */

import { isDividendFactKey, isInterestFactKey } from "../../facts/index.js";
import { exchangeRateGap, waitsForExchangeRate } from "../../incomeInDollars.js";
import { sum } from "../../money.js";
import {
  factsInCategory,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { icDiscBoycottDividend } from "../5713-schedule-c/income.js";
import { form8621Totals } from "../8621/totals.js";
import { figuredForm8814, form8814Totals } from "../8814/totals.js";
import { filesForm8815, savingsBondExclusionScope } from "../8815/resolveInfo.js";
import { bondCreditInterest } from "../8912/interest.js";
import { foreignAccountsOnReturn, unansweredOtherAssetKeys } from "../8938/resolveInfo.js";
import { receivedAmounts, receivedOnReturn, type Receipt } from "../passThrough/receipts.js";
import { bondPremium } from "./bondPremium.js";
import type { ForeignAccountFacts, PayerAmount, ScheduleBFilingInfo } from "./filingInfo.js";

/*
 * FinCEN Form 114 is required "if the aggregate value of foreign financial
 * accounts exceeds $10,000 at any time during 2025"
 * (irs-1040sb-inst-2025::sec::line-7a-question-2-see-fincen-form-114-and-its::b01).
 */
export const FINCEN_114_LIMIT = 10000;

/*
 * Line 7a from the Form 8938 asset facts: a Part V account, or a Part VI asset
 * answered as a financial account, is "a financial account located in a
 * foreign country"
 * (irs-1040sb-inst-2025::sec::line-7a-question-1-check-the-yes-box-if-at-any-time::b01).
 * Undefined with no account and no Part VI asset waiting for its answer. One
 * account worth more than $10,000 settles question 2; a smaller one does not
 * (the aggregate at any time is unknown).
 */
function foreignAccountFactsOf(inputs: ResolverInputs): ForeignAccountFacts | undefined {
  const accounts = foreignAccountsOnReturn(inputs);
  const unansweredAssetKeys = unansweredOtherAssetKeys(inputs);
  if (accounts.length === 0 && unansweredAssetKeys.length === 0) return undefined;
  const countries = accounts
    .map((account) => account.country)
    .filter((country): country is string => country !== undefined && country !== "");
  return {
    recorded: accounts.length > 0,
    countries: [...new Set(countries)],
    overFincenLimit: accounts.some((account) => account.maximumDollars > FINCEN_114_LIMIT),
    countriesIncomplete: countries.length < accounts.length,
    unansweredAssetKeys,
  };
}

/*
 * A K-1's payer rows: "List each payer's name and the amount"
 * (irs-1040sb-inst-2025::sec::line-1::b01); the estate or trust is the payer
 * (irs-1041k1-inst-2025::sec::box-1-interest-income::b01, ::box-2a-ordinary-dividends::b01).
 */
const k1PayerRows = (receipt: Receipt): PayerAmount[] =>
  receivedAmounts(receipt).map(({ entity, item }) => ({
    payerName: entity.name,
    amount: item.amount ?? 0,
  }));

/* The payer named for an IC-DISC's boycott income: the report names no IC-DISC. */
export const IC_DISC_BOYCOTT_PAYER = "IC-DISC deemed distribution (Schedule C (Form 5713), line 4)";

/*
 * A line 5 row for the IC-DISC's boycott income the shareholder reports, a
 * dividend (federal/5713-schedule-c/income.ts): its amount, no amount while
 * the answer waits, or its gap. None with no amount.
 */
function icDiscBoycottRows(inputs: ResolverInputs): PayerAmount[] {
  const income = icDiscBoycottDividend(inputs);
  const row = { payerName: IC_DISC_BOYCOTT_PAYER };
  if (income === "waits") return [{ ...row, amount: undefined }];
  if ("gap" in income) return [{ ...row, amount: undefined, gap: income.gap }];
  return income.amount === 0 ? [] : [{ ...row, amount: income.amount }];
}

/*
 * Schedule B line 5 rows: the parents' dividends, then each K-1's, then each
 * Form 8814 line 9. irs-8814-inst-2025::sec::line-9::b01: each Form 8814 line 9
 * is a line 5 row named "Form 8814", and Schedule B files when it plus the
 * parents' dividends is more than $1,500. A child's foreign account (Part III,
 * ::b07) has no fact.
 */
function scheduleBDividendPayers(inputs: ResolverInputs, k1Dividends: Receipt) {
  const form8814Rows = (figuredForm8814(form8814Totals(inputs))?.line9ByChild ?? [])
    .filter((line9) => line9 > 0)
    .map((line9) => ({ payerName: "Form 8814", amount: line9 }));
  return [
    ...payerAmounts(inputs, isDividendFactKey, (value) => sum(value.box1a)),
    ...k1PayerRows(k1Dividends),
    ...form8814Rows,
    // A PFIC's nonexcess distributions are dividends (irs-8621-inst-2025::sec::line-15c::b01, ::line-15a::b01).
    ...(form8621Totals(inputs)?.dividendPayers ?? []),
    ...icDiscBoycottRows(inputs),
  ];
}

// IRS Schedule B inst.: interest or dividends over $1,500, or a Part III "Yes".
export function resolveScheduleBInfo(inputs: ResolverInputs): ScheduleBFilingInfo {
  const k1Interest = receivedOnReturn(inputs, "interest_list");
  const k1Dividends = receivedOnReturn(inputs, "dividend_list");
  // A held tax credit bond's credit that no Form 1099-INT reports is interest (federal/8912/interest.ts).
  const bondInterest = bondCreditInterest(inputs);
  const premium = bondPremium(inputs);
  /*
   * Box 10 is accrued market discount the taxpayer includes currently under
   * section 1278(b) (irs-1099int-inst-2025::sec::box-10-market-discount::b01):
   * line 1 "Also include any accrued market discount that is includible in
   * income", taxable also on a tax-exempt bond (irs-1040sb-inst-2025::sec::line-1::b01).
   */
  const interestPayers = [
    ...payerAmounts(inputs, isInterestFactKey, (value) => sum(value.box1, value.box3, value.box10)),
    ...k1PayerRows(k1Interest),
    ...bondInterest,
    ...premium.rows,
  ];
  const dividendPayers = scheduleBDividendPayers(inputs, k1Dividends);
  // The explicit decision wins; with none, a Form 8938 account fact answers Yes.
  const foreignAccountFacts = foreignAccountFactsOf(inputs);
  const hasForeignFinancialAccount =
    boolDecision(inputs, "decisions.scope.has_foreign_financial_account") ??
    (foreignAccountFacts?.recorded === true ? true : undefined);
  // After a No, line 7 does not read the Part VI answers.
  const unansweredAssetKeys =
    hasForeignFinancialAccount === false ? [] : (foreignAccountFacts?.unansweredAssetKeys ?? []);
  const hasForeignTrust = boolDecision(inputs, "decisions.scope.has_foreign_trust");
  const partIII = {
    "decisions.scope.has_foreign_financial_account": hasForeignFinancialAccount,
    "decisions.scope.has_foreign_trust": hasForeignTrust,
  };
  const rounding = inputs.decisionByKey.get("decisions.rounding.schedule_b");
  const interest = sum(...interestPayers.map((interestPayer) => interestPayer.amount));
  const dividends = sum(...dividendPayers.map((dividendPayer) => dividendPayer.amount));
  const bondExclusion = savingsBondExclusionScope(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_b",
    fallbacks: [
      {
        rule: `fallback: interest $${interest} or dividends $${dividends} > $1,500, or a Part III "Yes"`,
        value:
          interest > 1500 ||
          dividends > 1500 ||
          hasForeignFinancialAccount === true ||
          hasForeignTrust === true,
      },
      // Line 3 takes Form 8815 line 14 (irs-8815-form-2025::sec::face-page-1::b03).
      {
        rule: "fallback: Form 8815 files (the savings bond interest exclusion, line 3)",
        value: filesForm8815(bondExclusion),
        triggeredByFactKeys: bondExclusion.resolution.derivation?.triggeredByFactKeys ?? [],
      },
      // MANUAL EDIT: a bond's interest the engine cannot figure shows its gap on line 1, not a blank Form 1040 line 2b.
      {
        rule: "fallback: a tax credit bond's interest is an engine gap (line 1)",
        value: bondInterest.some((row) => row.gap !== undefined),
      },
      // "interest income of less than the amount shown on a Form 1099 due to amortizable bond premium" (general-instructions::b01).
      {
        rule: "fallback: Form 1099-INT bond premium (box 11 or 12) with the section 171 election, or the election not answered (the ABP Adjustment, line 1)",
        value: premium.rows.length > 0,
        triggeredByFactKeys: premium.factKeys,
      },
      // The answer may make Part III a "Yes": the form files to ask it.
      {
        rule: "fallback: a Form 8938 Part VI asset does not say whether it is a financial account (line 7a)",
        value: unansweredAssetKeys.length > 0,
        triggeredByFactKeys: unansweredAssetKeys,
      },
    ],
  });
  return {
    mustFile: { "schedule-b": resolution },
    missingInputs: {
      "schedule-b": [...missingInputs(partIII), ...unansweredAssetKeys, ...premium.missingInputs],
    },
    interestPayers,
    rounding: rounding === "sum_rounded_rows" ? "sum_rounded_rows" : "round_total",
    dividendPayers,
    hasForeignFinancialAccount,
    foreignAccountFacts,
    hasForeignTrust,
    savingsBondExclusionGap: bondExclusion.exclusion.line9Gap,
    passThroughInterest: k1Interest,
    passThroughDividends: k1Dividends,
  };
}

/* A foreign-currency fact that lacks its rate lists the payer with no amount: the row and the total wait. */
function payerAmounts(
  inputs: ResolverInputs,
  isKind: (key: string) => boolean,
  amountOf: (v: Record<string, unknown>) => number,
): PayerAmount[] {
  return factsInCategory(inputs, "investment_income")
    .filter((row) => isKind(row.key))
    .map((row) => {
      const value = row.value as Record<string, unknown>;
      const gap = exchangeRateGap(value);
      const notConverted = waitsForExchangeRate(value) || gap !== undefined;
      const amount = notConverted ? undefined : amountOf(value);
      return {
        payerName: String(value.payerName ?? ""),
        amount,
        ...(gap !== undefined && { gap }),
      };
    })
    .filter((payer) => payer.amount !== 0);
}

function boolDecision(inputs: ResolverInputs, key: string): boolean | undefined {
  const value = inputs.decisionByKey.get(key);
  return typeof value === "boolean" ? value : undefined;
}
