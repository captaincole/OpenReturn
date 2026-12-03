/*
 * Form 4952 answers: the amounts the taxpayer states (a brokerage statement
 * shows the margin interest; last year's Form 4952 line 7 the carryover).
 * The income side (lines 4a–4f) comes from the interest, dividend and trade facts.
 */

export const INVESTMENT_INTEREST_KEYS = {
  /* Line 1: investment interest expense paid or accrued this year. */
  expensePaid: "investment_interest.expense_paid",
  /* Line 2: disallowed investment interest expense carried over from last year's line 7. */
  disallowedCarryover: "investment_interest.disallowed_carryover",
  /*
   * Form 6251 line 2c, AMT Form 4952 line 2: last year's AMT Form 4952 line 7, the
   * carryover the AMT refiguring of the form starts from (the same as the regular
   * one when no AMT Form 4952 was figured last year).
   */
  amtDisallowedCarryover: "investment_interest.amt_disallowed_carryover",
  /* Line 4g: qualified dividends and net capital gain elected as investment income. */
  electedQualifiedDividendsAndGain: "investment_interest.elected_qualified_dividends_and_gain",
  /*
   * Line 5: allowed deductions directly connected with investment income, other
   * than interest (depreciation, depletion, investment expenses from a K-1 that
   * the return deducts). Not advisory, custodial or management fees: those are
   * miscellaneous itemized deductions, not allowed for 2025 (Form 4952, Line 5).
   * Not a portfolio royalty's Schedule E expenses: Form 4952 and FTB 3526 add
   * those to line 5 themselves (federal/4952/otherIncome.ts).
   */
  investmentExpenses: "investment_interest.investment_expenses",
  /* FTB 3526 line 2: last year's FTB 3526 line 7, California's own carryover (it differs from the federal one). */
  caDisallowedCarryover: "investment_interest.ca_disallowed_carryover",
  /*
   * Schedule P (540) line 7: last year's AMT FTB 3526 line 7, the carryover the
   * AMT refiguring of the form starts from (the same as the regular one when no
   * AMT form was filed last year).
   */
  caAmtDisallowedCarryover: "investment_interest.ca_amt_disallowed_carryover",
  /*
   * FTB 3526 line 4e: a separate California election of net capital gain as
   * investment income. Absent, the federal Form 4952 line 4g election stands
   * for California (R&TC section 17024.5(e)); 0 elects none for California.
   */
  caElectedNetCapitalGain: "investment_interest.ca_elected_net_capital_gain",
  /*
   * FTB 3526 line 1, stated only when California's amount is not the federal
   * line 1: interest on debt that carries U.S. obligations is out (R&TC section
   * 17280), interest on home equity debt California treats as qualified
   * residence interest is out (R&TC section 17225(b)), and interest on debt that
   * carries another state's bonds, which federal law disallows, is in.
   */
  caExpensePaid: "investment_interest.ca_expense_paid",
  /*
   * FTB 3526 line 4c: the long-term part of the California capital loss
   * carryover from 2024 (capital_gains.ca_loss_carryover), from last year's
   * Capital Loss Carryover Worksheet figured with California amounts. Asked
   * only when California's carryover is not the federal one.
   */
  caLongTermLossCarryover: "investment_interest.ca_long_term_loss_carryover",
} as const;
