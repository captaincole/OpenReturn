/*
 * Schedule A line 5a without the general sales tax election: the state and
 * local income taxes paid in 2025, on the cash basis
 * (irs-1040sa-inst-2025::sec::state-and-local-income-taxes::b01, ::b02):
 * - tax withheld from pay (W-2 boxes 17 and 19) and on the other information
 *   returns the engine holds (W-2G box 15, 1099-G box 11, 1099-INT box 17,
 *   1099-K box 8, 1099-MISC box 16, 1099-NEC box 5, 1099-R boxes 14 and 17),
 *   for every state and locality;
 * - mandatory contributions to a state disability or family leave fund, from
 *   W-2 box 14;
 * - estimated payments made during 2025, with a prior-year refund credited to 2025;
 * - tax paid in 2025 for a prior year, such as the balance due with the 2024 return.
 * "Don't reduce your deduction by any" refund (::b02): nothing is subtracted.
 */

import {
  CA_PAYMENT_KEYS,
  getGamblingWinningsFacts,
  getGovernmentPaymentsFacts,
  getNonemployeeCompensationFacts,
  getPaymentTransactionsFacts,
  isInterestFactKey,
  isMiscIncomeFactKey,
  isRetirementDistributionFactKey,
  STATE_INCOME_TAX_KEYS,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { factsInCategory, num, type ResolverInputs } from "../../resolverInputs.js";

export const STATE_ESTIMATED_PAYMENTS = STATE_INCOME_TAX_KEYS.estimatedPayments;
export const STATE_PRIOR_YEAR_BALANCE_PAID = STATE_INCOME_TAX_KEYS.priorYearBalancePaid;

type Box = Record<string, unknown>;

const boxesOf = (rows: ReadonlyArray<{ value: unknown }>): Box[] =>
  rows.map((row) => row.value as Box);

function rowsWithKey(inputs: ResolverInputs, category: string, isKey: (key: string) => boolean) {
  return boxesOf(factsInCategory(inputs, category).filter((row) => isKey(row.key)));
}

/* The amounts in one box of each form. */
const amountsIn = (forms: Box[], box: string): unknown[] => forms.map((form) => form[box]);

/* Withholding on the Forms W-2: state (box 17) and local (box 19) income tax. */
function wageWithholding(inputs: ResolverInputs): unknown[] {
  const forms = boxesOf(factsInCategory(inputs, "wages"));
  return [...amountsIn(forms, "box17"), ...amountsIn(forms, "box19")];
}

/* Withholding on the other information returns, every state and locality (::b01). */
function otherFormsWithholding(inputs: ResolverInputs): unknown[] {
  const retirement = rowsWithKey(inputs, "retirement", isRetirementDistributionFactKey);
  return [
    ...amountsIn(getGamblingWinningsFacts(inputs.facts) as unknown as Box[], "box15"),
    ...amountsIn(getGovernmentPaymentsFacts(inputs.facts) as unknown as Box[], "box11"),
    ...amountsIn(rowsWithKey(inputs, "investment_income", isInterestFactKey), "box17"),
    ...amountsIn(boxesOf(getPaymentTransactionsFacts(inputs.facts)), "box8"),
    ...amountsIn(rowsWithKey(inputs, "other", isMiscIncomeFactKey), "box16"),
    ...amountsIn(boxesOf(getNonemployeeCompensationFacts(inputs.facts)), "box5"),
    ...amountsIn(retirement, "box14"),
    ...amountsIn(retirement, "box17"),
  ];
}

/*
 * W-2 box 14 labels of mandatory contributions to a state disability or family
 * leave fund the instructions name (::b01, ::b02): California SDI (which pays
 * California's Paid Family Leave), New Jersey and New York disability and
 * family leave, Rhode Island TDI. Compared as letters only, upper case: "CA SDI",
 * "CA-SDI" and "casdi" are one label. VPDI (a voluntary plan in place of the
 * state fund) is not the state fund, so it does not count.
 */
const STATE_FUND_LABELS: ReadonlySet<string> = new Set([
  "SDI",
  "CASDI",
  "NJSDI",
  "NJFLI",
  "NYSDI",
  "NYPFL",
  "RITDI",
]);
const CALIFORNIA_SDI = "CASDI";

const isLetter = (character: string) => character.toLowerCase() !== character.toUpperCase();
const lettersOnly = (label: string) => [...label.toUpperCase()].filter(isLetter).join("");

function isStateFundLabel(label: unknown): boolean {
  if (typeof label !== "string") return false;
  const letters = lettersOnly(label);
  return STATE_FUND_LABELS.has(letters) || letters.includes(CALIFORNIA_SDI);
}

function stateFundContributions(inputs: ResolverInputs): unknown[] {
  const entries = boxesOf(factsInCategory(inputs, "wages")).flatMap((form) =>
    Array.isArray(form.box14) ? (form.box14 as Box[]) : [],
  );
  return entries.filter((entry) => isStateFundLabel(entry?.label)).map((entry) => entry.amount);
}

/* Line 5a's income taxes; a stated answer that is missing counts as 0 while it is asked. */
export function stateLocalIncomeTaxPaid(inputs: ResolverInputs): number {
  return sum(
    ...wageWithholding(inputs),
    ...otherFormsWithholding(inputs),
    ...stateFundContributions(inputs),
    num(inputs, STATE_ESTIMATED_PAYMENTS),
    num(inputs, CA_PAYMENT_KEYS.priorYearOverpaymentApplied),
    num(inputs, STATE_PRIOR_YEAR_BALANCE_PAID),
  );
}

/* The answers line 5a asks of an itemizer who deducts income taxes; 0 is an answer. */
export function stateIncomeTaxAnswers(inputs: ResolverInputs): Record<string, unknown> {
  return {
    [STATE_ESTIMATED_PAYMENTS]: num(inputs, STATE_ESTIMATED_PAYMENTS),
    [STATE_PRIOR_YEAR_BALANCE_PAID]: num(inputs, STATE_PRIOR_YEAR_BALANCE_PAID),
  };
}
