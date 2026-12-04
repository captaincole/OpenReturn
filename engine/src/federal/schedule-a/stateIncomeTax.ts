/*
 * Schedule A line 5a without the general sales tax election: the state and
 * local income taxes paid in 2025, on the cash basis
 * (irs-1040sa-inst-2025::sec::state-and-local-income-taxes::b01, ::b02):
 * - tax withheld from pay (W-2 boxes 17 and 19) and on the other information
 *   returns the engine holds (W-2G box 15, 1099-G box 11, 1099-DIV box 16, 1099-INT box 17,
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
  isDividendFactKey,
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

/*
 * One amount of income tax withheld on an information return, with what its
 * form prints next to it: the state box (a state, or a state and the payer's
 * state number) of a state tax, the locality of a local tax. Form 540 line 71
 * reads the state taxes of California (state/ca/540/withholding.ts).
 */
export interface TaxWithheld {
  amount: unknown;
  /* "state": a state income tax box; "local": a city, local or county tax box. */
  level: "state" | "local";
  /* The state box, or the locality name, as printed; undefined when blank. */
  where: unknown;
  /* "W-2", or another form: Form 540 line 71 adds the W-2s on their own. */
  form: "W-2" | "other";
}

/* The amount box and the state box of each form of one kind. */
const withheldIn = (
  forms: Box[],
  amountBox: string,
  whereBox: string,
  level: TaxWithheld["level"] = "state",
  form: TaxWithheld["form"] = "other",
): TaxWithheld[] =>
  forms.map((each) => ({ amount: each[amountBox], level, where: each[whereBox], form }));

/* Withholding on the Forms W-2: state (box 17, state in box 15) and local (box 19, locality in box 20). */
function wageWithholding(inputs: ResolverInputs): TaxWithheld[] {
  const forms = boxesOf(factsInCategory(inputs, "wages"));
  return [
    ...withheldIn(forms, "box17", "box15", "state", "W-2"),
    ...withheldIn(forms, "box19", "box20", "local", "W-2"),
  ];
}

/*
 * Withholding on the other information returns, every state and locality
 * (::b01): W-2G box 15 (state in box 13), 1099-G box 11 (box 10a), 1099-DIV
 * box 16 (box 14), 1099-INT box 17 (box 15), 1099-K box 8 (box 6), 1099-MISC box 16 (box 17), 1099-NEC
 * box 5 (box 6), 1099-R box 14 (box 15) and its local tax in box 17 (locality in box 18).
 */
function otherFormsWithholding(inputs: ResolverInputs): TaxWithheld[] {
  const retirement = rowsWithKey(inputs, "retirement", isRetirementDistributionFactKey);
  return [
    ...withheldIn(getGamblingWinningsFacts(inputs.facts) as unknown as Box[], "box15", "box13"),
    ...withheldIn(getGovernmentPaymentsFacts(inputs.facts) as unknown as Box[], "box11", "box10a"),
    ...withheldIn(rowsWithKey(inputs, "investment_income", isDividendFactKey), "box16", "box14"),
    ...withheldIn(rowsWithKey(inputs, "investment_income", isInterestFactKey), "box17", "box15"),
    ...withheldIn(boxesOf(getPaymentTransactionsFacts(inputs.facts)), "box8", "box6"),
    ...withheldIn(rowsWithKey(inputs, "other", isMiscIncomeFactKey), "box16", "box17"),
    ...withheldIn(boxesOf(getNonemployeeCompensationFacts(inputs.facts)), "box5", "box6"),
    ...withheldIn(retirement, "box14", "box15"),
    ...withheldIn(retirement, "box17", "box18", "local"),
  ];
}

/* Every state and local income tax withheld on the forms the engine holds. */
export const taxWithheld = (inputs: ResolverInputs): TaxWithheld[] => [
  ...wageWithholding(inputs),
  ...otherFormsWithholding(inputs),
];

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
    ...taxWithheld(inputs).map((withheld) => withheld.amount),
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
