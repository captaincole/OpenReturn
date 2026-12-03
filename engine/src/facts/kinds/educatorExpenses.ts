/*
 * Schedule 1 line 11 answers: the qualified expenses an eligible educator paid in
 * the tax year (irs-1040-inst-2025::sec::adjustments-to::b01), reduced by the
 * amounts the instructions list (::b02): excluded U.S. savings bond interest (Form
 * 8815), nontaxable qualified tuition program (529) earnings, nontaxable Coverdell
 * ESA earnings, and reimbursements not reported in W-2 box 1.
 * An eligible educator is a K-12 teacher, instructor, counselor, principal or aide
 * who worked in a school for at least 900 hours during a school year. Cade records
 * the amount only for a person who meets that test. One key per spouse: neither
 * spouse can deduct more than $300.
 */

export const EDUCATOR_EXPENSE_KEYS = {
  taxpayer: "adjustments.educator_expenses.taxpayer",
  spouse: "adjustments.educator_expenses.spouse",
} as const;

/*
 * Form 8815 line 9 answers: the same expenses before the reduction for excluded
 * savings bond interest, still after the other reductions. "For purposes of
 * figuring the amount to put on Form 8815, line 9, do not reduce your educator
 * expenses, if any, by the amount on Form 8815, line 14"
 * (irs-8815-form-2025::sec::step-action::b02). A number; asked only when Form
 * 8815 files and an educator expense is stated.
 */
export const EDUCATOR_EXPENSES_BEFORE_SAVINGS_BOND_KEYS = {
  taxpayer: "adjustments.educator_expenses_before_savings_bond.taxpayer",
  spouse: "adjustments.educator_expenses_before_savings_bond.spouse",
} as const;
