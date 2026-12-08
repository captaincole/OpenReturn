import type { FactsView } from "../../types.js";

export const PRIOR_YEAR_KEYS = {
  /* Picks the 100% / 110% safe harbor. */
  federalAgi: "prior_year.federal_agi",
  /*
   * The 2024 tax as Form 2210 line 8 figures it, before the 110%: 2024 Form 1040
   * line 22 plus the listed Schedule 2 lines, less the listed refundable credits
   * (irs-2210-inst-2025::sec::line-8::b01, line-19::b02). On a 2025 joint return
   * after 2024 separate returns, both spouses' 2024 tax; on a 2025 separate
   * return after a 2024 joint return, this filer's share (line-19::b03).
   */
  federalTax: "prior_year.federal_tax",
  /*
   * true when the filer (or either spouse) filed a joint 2024 return. Form 2210
   * box E compares it with the 2025 filing status.
   */
  filedJointReturn: "prior_year.filed_joint_return",
  /*
   * true when there was no 2024 return, or it covered less than 12 months:
   * Form 2210 line 8 stays blank and line 9 is line 5 (line-19::b03).
   */
  noTwelveMonthReturn: "prior_year.no_twelve_month_return",
  /*
   * Asked only when prior_year.no_twelve_month_return is true: true when, for
   * 2024, the filer had no federal tax liability, was a U.S. citizen or
   * resident alien for the whole year, and the 2024 tax year was (or would
   * have been, had a return been required) a full 12 months. On a 2025 joint
   * return, both spouses. Then no estimated tax penalty applies and neither
   * Form 2210 nor Form 2210-F files (irs-2210-inst-2025::sec::exceptions-to-the-penalty::b01;
   * irs-2210f-inst-2025::sec::exceptions-to-the-penalty::b01; 26 U.S.C. 6654(e)(2)). With a 12-month 2024 return, line 8 takes the
   * stated 2024 tax instead, and a tax of 0 gives no penalty.
   */
  noLiabilityFullYearResident: "prior_year.no_liability_full_year_resident",
  /*
   * The 2024 California tax as FTB 5805 line 5 and FTB 5805F line 9 take it:
   * 2024 Form 540 lines 48, 61 and 62 and any IRC Section 453A interest from
   * line 63, less the line 34 tax on lump-sum and accumulation distributions
   * (ca-5805-inst-2025::sec::part-ii-computing-the-required-annual-payment::b01).
   */
  caTax: "prior_year.ca_tax",
  /*
   * The California AGI on the 2024 return (Form 540 line 17): FTB 5805 line 5
   * takes 110% of the 2024 tax when it is more than $150,000 ($75,000 on a
   * 2025 separate return) (ca-5805-inst-2025::sec::part-ii-computing-the-required-annual-payment::b02).
   */
  caAgi: "prior_year.ca_agi",
  /*
   * FTB 5805F line 8: the 2024 Form 540 line 34 tax on lump-sum distributions
   * and accumulation distributions of trusts. Recorded only when there was one.
   */
  caLumpSumTax: "prior_year.ca_lump_sum_tax",
  /*
   * FTB 5805F exception 2: the 2024 Form 540 lines 71 and 73, California tax
   * withheld (ca-5805f-inst-2025::sec::d-exceptions-to-the-penalty::b01).
   */
  caWithholding: "prior_year.ca_withholding",
  /*
   * true when there was no 2024 California return, or it covered less than 12
   * months: FTB 5805F lines 7 to 9 stay blank and line 10 is line 4.
   */
  caNoTwelveMonthReturn: "prior_year.ca_no_twelve_month_return",
  /*
   * Asked only when prior_year.ca_no_twelve_month_return is true: true when,
   * for 2024, the filer had no California tax liability and the 2024 tax year
   * was (or would have been, had a return been required) a full 12 months
   * (ca-5805f-inst-2025::sec::d-exceptions-to-the-penalty::b01, Exception 4;
   * R&TC 19136(c)(2)). Unlike federal prior_year.no_liability_full_year_resident,
   * there is no U.S. citizenship or residency prong.
   */
  caNoLiabilityFullYear: "prior_year.ca_no_liability_full_year",
  /*
   * Form 1116 line 10: unused foreign tax from earlier years that may be carried
   * to 2025 in the category, a number (0 when none). It is Schedule B (Form 1116)
   * line 3, column (xiv) (irs-1116-inst-2025::sec::part-iii-figuring-the-credit::b01).
   */
  foreignTaxCarryoverPassive: "prior_year.foreign_tax_carryover_passive",
  foreignTaxCarryoverGeneral: "prior_year.foreign_tax_carryover_general",
  /*
   * Form 6251 line 8: the AMT foreign tax credit carryover to 2025 in the
   * category, line 10 of the AMT Form 1116 ("Use your AMTFTC carryover, if any,
   * on line 10", irs-6251-inst-2025::sec::foreign-earned-income-tax-worksheet-line-7::b10).
   * Asked only when the regular carryover of the category is above 0.
   */
  amtForeignTaxCarryoverPassive: "prior_year.amt_foreign_tax_carryover_passive",
  amtForeignTaxCarryoverGeneral: "prior_year.amt_foreign_tax_carryover_general",
  /*
   * Form 1116 line 16: true when an earlier year left an overall foreign loss, a
   * separate limitation loss or an overall domestic loss account with a balance
   * (irs-1116-inst-2025::sec::line-16::b06–b13). The engine cannot recapture one.
   */
  foreignLossAccounts: "prior_year.foreign_loss_accounts",
} as const;

export interface PriorYear {
  federalAgi?: number;
  federalTax?: number;
  caTax?: number;
  factKeys: string[];
}

export function getPriorYear(facts: FactsView): PriorYear {
  const out: PriorYear = { factKeys: [] };
  const read = (key: string): number | undefined => {
    const row = facts.get(key);
    if (row === undefined) return undefined;
    out.factKeys.push(key);
    return row.value as number;
  };
  out.federalAgi = read(PRIOR_YEAR_KEYS.federalAgi);
  out.federalTax = read(PRIOR_YEAR_KEYS.federalTax);
  out.caTax = read(PRIOR_YEAR_KEYS.caTax);
  return out;
}
