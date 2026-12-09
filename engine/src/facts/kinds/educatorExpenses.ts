/*
 * Schedule 1 line 11 answers: the qualified expenses an eligible educator paid in
 * the tax year (irs-1040-inst-2025::sec::adjustments-to::b01), reduced by the
 * amounts the instructions list (::b02) but one: nontaxable qualified tuition
 * program (529) earnings, nontaxable Coverdell ESA earnings, and reimbursements
 * not reported in W-2 box 1. Not by the excluded U.S. savings bond interest:
 * the engine figures Form 8815 line 14 and takes it off line 11
 * (federal/schedule-1/educatorExpenses.ts), and Form 8815 line 9 reads the
 * expenses before it.
 * An eligible educator is a K-12 teacher, instructor, counselor, principal or aide
 * who worked in a school for at least 900 hours during a school year. Cade records
 * the amount only for a person who meets that test. One key per spouse: neither
 * spouse can deduct more than $300.
 */

export const EDUCATOR_EXPENSE_KEYS = {
  taxpayer: "adjustments.educator_expenses.taxpayer",
  spouse: "adjustments.educator_expenses.spouse",
} as const;
