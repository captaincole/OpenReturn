import {
  INVESTMENT_INTEREST_KEYS,
  isDividendFactKey,
  isInterestFactKey,
  readInstallmentSaleFacts,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  missingInputs,
  num,
  resolveMustFile,
  sumInvestmentBox,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { Form4952FilingInfo } from "./filingInfo.js";
import { waitsForInvestmentAnswer } from "./lines.js";

/* Lines 4d–4f: the installment sales of a timeshare or lot (code 1) with no answer whether it was held for investment. */
const installmentSalesToAsk = (inputs: ResolverInputs): string[] =>
  readInstallmentSaleFacts(inputs.facts)
    .sales.filter((sale) => waitsForInvestmentAnswer(sale.value))
    .map((sale) => sale.key);

type Answers = Record<keyof typeof INVESTMENT_INTEREST_KEYS, number | undefined>;

/* Every line the taxpayer states, and each code 1 sale's answer for lines 4d–4f. */
const answersToAsk = (inputs: ResolverInputs, answers: Partial<Answers>): string[] => [
  ...missingInputs({
    [INVESTMENT_INTEREST_KEYS.expensePaid]: answers.expensePaid,
    [INVESTMENT_INTEREST_KEYS.disallowedCarryover]: answers.disallowedCarryover,
    [INVESTMENT_INTEREST_KEYS.electedQualifiedDividendsAndGain]:
      answers.electedQualifiedDividendsAndGain,
    [INVESTMENT_INTEREST_KEYS.investmentExpenses]: answers.investmentExpenses,
  }),
  ...installmentSalesToAsk(inputs),
];

/*
 * irs-4952-form-2025::sec::who-must-file::b01: an individual files Form 4952 to
 * deduct investment interest expense, except when interest and ordinary
 * dividends less qualified dividends exceed the expense, there are no other
 * investment expenses, and there is no carryover from last year (the IRS
 * exception does not ask for interest or dividends only; California's does). With no expense and no carryover there is nothing
 * to deduct. The exception needs both answers: while one is missing, the form
 * files and asks for it, so the engine never takes an unanswered question for 0.
 */
export function resolve4952Info(inputs: ResolverInputs): Form4952FilingInfo {
  const answers = {
    expensePaid: num(inputs, INVESTMENT_INTEREST_KEYS.expensePaid),
    disallowedCarryover: num(inputs, INVESTMENT_INTEREST_KEYS.disallowedCarryover),
    electedQualifiedDividendsAndGain: num(
      inputs,
      INVESTMENT_INTEREST_KEYS.electedQualifiedDividendsAndGain,
    ),
    investmentExpenses: num(inputs, INVESTMENT_INTEREST_KEYS.investmentExpenses),
  };
  /* Interest as 1040 line 2b counts it: 1099-INT box 1 plus box 3 (Treasury and savings bonds). */
  const interest = sum(
    sumInvestmentBox(inputs, "box1", isInterestFactKey),
    sumInvestmentBox(inputs, "box3", isInterestFactKey),
  );
  const ordinaryDividends = sumInvestmentBox(inputs, "box1a", isDividendFactKey);
  const qualifiedDividends = sumInvestmentBox(inputs, "box1b", isDividendFactKey);
  const expense = sum(answers.expensePaid, answers.disallowedCarryover);
  const hasExpense = (answers.expensePaid ?? 0) > 0 || (answers.disallowedCarryover ?? 0) > 0;
  const exception =
    answers.investmentExpenses === 0 &&
    answers.disallowedCarryover === 0 &&
    sum(interest, ordinaryDividends, -qualifiedDividends) > expense;
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_4952",
    fallbacks: [
      {
        rule: `fallback: investment interest expense $${expense} to deduct (${hasExpense}) and the Who Must File exception does not apply (${!exception})`,
        value: hasExpense && !exception,
        triggeredByFactKeys: [
          INVESTMENT_INTEREST_KEYS.expensePaid,
          INVESTMENT_INTEREST_KEYS.disallowedCarryover,
        ],
      },
    ],
  });
  const files = resolution.value === true;
  return {
    mustFile: { "form-4952": resolution },
    /* Every line the taxpayer states is asked while the form files; 0 is an answer. */
    missingInputs: {
      "form-4952": files ? answersToAsk(inputs, answers) : [],
    },
    investmentInterestPaid: answers.expensePaid,
    noFormException: hasExpense && exception,
    disallowedInterestCarryover: answers.disallowedCarryover,
    electedQualifiedDividendsAndGain: answers.electedQualifiedDividendsAndGain,
    investmentExpenses: answers.investmentExpenses,
    grossInvestmentIncome: sum(interest, ordinaryDividends),
    form4952QualifiedDividends: qualifiedDividends,
  };
}
