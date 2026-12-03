import {
  CA_ANNUALIZED_PERIODS,
  CA_ESTIMATED_TAX_PENALTY_KEYS,
  CA_PAYMENT_KEYS,
  getCaEstimatedTaxPaymentFacts,
  isCaAnnualizedPeriod,
  isCaEstimatedTaxWaiver,
  isCaUnevenWithholding,
  makeCaAnnualizedPeriodFactKey,
  PRIOR_YEAR_KEYS,
  type CaAnnualizedPeriodFactValue,
} from "../../../facts/index.js";
import { dayNumber } from "../../../federal/2210/dates.js";
import { roundDollars, sum } from "../../../money.js";
import {
  filingStatusOf,
  missingInputs,
  num,
  resolveMustFile,
  type MustFileFallback,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { farmerTestWaitingKeys, resolve5805FMustFile } from "../5805f/mustFile.js";
import { CA_DUE_DATES_2025 } from "./dates.js";
import type { Form5805Answers, Form5805FilingInfo } from "./filingInfo.js";
import { NO_PENALTY_BELOW, NO_PENALTY_BELOW_SEPARATE } from "./partII.js";

const MUST_FILE_5805_KEY = "decisions.scope.must_file_5805";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540_2EZ_KEY = "decisions.scope.must_file_540_2ez";
const BAD_DATE =
  "A 540-ES payment date or the day the underpayment was paid is not a calendar date (YYYY-MM-DD), so the penalty cannot be figured.";

function annualizedPeriods(inputs: ResolverInputs) {
  const keys = CA_ANNUALIZED_PERIODS.map(makeCaAnnualizedPeriodFactKey);
  const raw = keys.map((key) => inputs.factByKey.get(key));
  const values = raw.filter(isCaAnnualizedPeriod);
  return {
    keys,
    stated: keys.filter((_, index) => raw[index] !== undefined),
    values: values.length === keys.length ? (values as CaAnnualizedPeriodFactValue[]) : undefined,
    waiting: keys.filter((_, index) => !isCaAnnualizedPeriod(raw[index])),
  };
}

/*
 * "Do not complete or file this form if" the 2024 tax less credits, the
 * withholding credit included, was under $500 ($250 separate), or the 2024
 * return had no tax (ca-5805-face-2025::sec::face-header::b01; R&TC
 * 19136(c)(2), ca-rtc-2025::sec::s19136::c). A 2024 tax under the limit
 * settles it; from the limit up, the 2024 withholding decides, and the form
 * waits while it is not stated (priorYearWithholdingWaits).
 */
function priorYearException(inputs: ResolverInputs, separateReturn: boolean): boolean {
  const tax = num(inputs, PRIOR_YEAR_KEYS.caTax);
  if (tax === undefined) return false;
  const limit = separateReturn ? NO_PENALTY_BELOW_SEPARATE : NO_PENALTY_BELOW;
  return tax - (num(inputs, PRIOR_YEAR_KEYS.caWithholding) ?? 0) < limit;
}

function priorYearWithholdingWaits(inputs: ResolverInputs, separateReturn: boolean): boolean {
  const tax = num(inputs, PRIOR_YEAR_KEYS.caTax);
  const limit = separateReturn ? NO_PENALTY_BELOW_SEPARATE : NO_PENALTY_BELOW;
  return (
    tax !== undefined && tax >= limit && num(inputs, PRIOR_YEAR_KEYS.caWithholding) === undefined
  );
}

/*
 * The form's lines read Form 540's. Form 540NR names it as a gap on its line
 * 123 (540nr/californiaForms.ts runs this resolver as a resident's). Form 540
 * 2EZ attaches no FTB 5805: "The FTB will figure the underpayment penalty for
 * you" (540-2ez/qualification.ts).
 */
const files540 = (inputs: ResolverInputs): boolean =>
  inputs.decisionByKey.get(MUST_FILE_540_KEY) === true &&
  inputs.decisionByKey.get(MUST_FILE_540_2EZ_KEY) !== true;

/*
 * Who files: on a Form 540 return, the form is figured when the 2024 tax is
 * known, or the 2024 year had no 12-month return, and "If you answer 'Yes' to
 * any of the questions in Part I ... complete this form and attach it"
 * (ca-5805-inst-2025::sec::b-who-must-file::b01). A farmer or fisherman files
 * FTB 5805F instead (ca-5805-inst-2025::sec::g-farmers-and-fishermen::b01),
 * and the 2024 exceptions stop it. The form leaves the return when it figures
 * no penalty and no Part I answer is Yes (filesOnlyWithAmountOn in bindings.ts).
 */
function mustFileFallbacks(inputs: ResolverInputs, separateReturn: boolean): MustFileFallback[] {
  const blocked =
    !files540(inputs) ||
    resolve5805FMustFile(inputs).value === true ||
    priorYearException(inputs, separateReturn);
  const on = (value: boolean) => value && !blocked;
  const keys = CA_ESTIMATED_TAX_PENALTY_KEYS;
  const partIYes = [
    keys.waiver,
    keys.unevenWithholding,
    ...annualizedPeriods(inputs).stated,
  ].filter((key) => inputs.factByKey.get(key) !== undefined);
  return [
    {
      rule: "fallback: prior-year CA tax is known and FTB 5805F does not file",
      value: on(num(inputs, PRIOR_YEAR_KEYS.caTax) !== undefined),
      triggeredByFactKeys: [PRIOR_YEAR_KEYS.caTax],
    },
    {
      rule: "fallback: no 12-month 2024 California return",
      value: on(inputs.factByKey.get(PRIOR_YEAR_KEYS.caNoTwelveMonthReturn) === true),
      triggeredByFactKeys: [PRIOR_YEAR_KEYS.caNoTwelveMonthReturn],
    },
    {
      rule: "fallback: a Part I answer is Yes (waiver, annualized income, uneven withholding)",
      value: on(partIYes.length > 0),
      triggeredByFactKeys: partIYes,
    },
  ];
}

/* Line 8 and Worksheet II line 2: dated 540-ES payments and the applied 2024 overpayment (column (a)). */
function payments(inputs: ResolverInputs) {
  const dated = getCaEstimatedTaxPaymentFacts(inputs.facts).map((fact) => ({
    day: dayNumber(fact.value.date),
    amount: roundDollars(fact.value.amount),
  }));
  const total = num(inputs, CA_PAYMENT_KEYS.estimatedTax);
  const overpayment = num(inputs, CA_PAYMENT_KEYS.priorYearOverpaymentApplied);
  const datedSum = sum(...dated.map((payment) => payment.amount));
  const readable = dated.every((payment) => payment.day !== undefined);
  const list = dated.flatMap((payment) =>
    payment.day === undefined ? [] : [{ day: payment.day, amount: payment.amount }],
  );
  if (overpayment !== undefined && overpayment > 0) {
    list.push({ day: CA_DUE_DATES_2025[0], amount: roundDollars(overpayment) });
  }
  return {
    estimatedPayments: list,
    estimatedPaymentsTotal:
      total === undefined && overpayment === undefined
        ? undefined
        : roundDollars(sum(total, overpayment)),
    datedPaymentsWait: datedSum !== roundDollars(total ?? 0),
    readable,
  };
}

function answersOf(inputs: ResolverInputs, separateReturn: boolean): Form5805Answers {
  const keys = CA_ESTIMATED_TAX_PENALTY_KEYS;
  const paid = payments(inputs);
  const waiver = inputs.factByKey.get(keys.waiver);
  const uneven = inputs.factByKey.get(keys.unevenWithholding);
  const paidOnRaw = inputs.factByKey.get(keys.underpaymentPaidOn);
  const paidOn = typeof paidOnRaw === "string" ? dayNumber(paidOnRaw) : undefined;
  const badDate = !paid.readable || (paidOnRaw !== undefined && paidOn === undefined);
  return {
    files540: files540(inputs),
    separateReturn,
    filingStatus: filingStatusOf(inputs),
    noTwelveMonthReturn: inputs.factByKey.get(PRIOR_YEAR_KEYS.caNoTwelveMonthReturn) === true,
    priorYearWithholdingWaits: priorYearWithholdingWaits(inputs, separateReturn),
    estimatedPayments: paid.estimatedPayments,
    estimatedPaymentsTotal: paid.estimatedPaymentsTotal,
    datedPaymentsWait: paid.datedPaymentsWait,
    waiver: isCaEstimatedTaxWaiver(waiver) ? waiver : undefined,
    unevenWithholding: isCaUnevenWithholding(uneven)
      ? [uneven.april15, uneven.june15, uneven.september15, uneven.january15]
      : undefined,
    underpaymentPaidOn: paidOn,
    filedBeforeFebruary1: inputs.factByKey.get(keys.filedAndPaidBeforeFebruary1) === true,
    annualizedPeriods: annualizedPeriods(inputs).values,
    gap: badDate ? BAD_DATE : undefined,
  };
}

/* The answers the form waits on once it files. */
function required(inputs: ResolverInputs, answers: Form5805Answers): string[] {
  const periods = annualizedPeriods(inputs);
  const asked: Record<string, unknown> = {
    ...Object.fromEntries(farmerTestWaitingKeys(inputs).map((key) => [key, undefined])),
  };
  /* Line 5: the 2024 tax and, for its 110% rule, the 2024 California AGI. */
  if (!answers.noTwelveMonthReturn) {
    asked[PRIOR_YEAR_KEYS.caTax] = num(inputs, PRIOR_YEAR_KEYS.caTax);
    asked[PRIOR_YEAR_KEYS.caAgi] = num(inputs, PRIOR_YEAR_KEYS.caAgi);
  }
  if (answers.priorYearWithholdingWaits) asked[PRIOR_YEAR_KEYS.caWithholding] = undefined;
  if (answers.datedPaymentsWait) asked[CA_ESTIMATED_TAX_PENALTY_KEYS.paymentOn] = undefined;
  if (answers.filedBeforeFebruary1) {
    asked[CA_ESTIMATED_TAX_PENALTY_KEYS.underpaymentPaidOn] = answers.underpaymentPaidOn;
  }
  if (periods.stated.length > 0) for (const key of periods.waiting) asked[key] = undefined;
  return missingInputs(asked);
}

/*
 * FTB 5805 (ca-5805-inst-2025): who files and the answers it reads. Form 540's
 * lines come in through the bindings.
 */
export function resolve5805Info(inputs: ResolverInputs): Form5805FilingInfo {
  const { factByKey, decisionByKey } = inputs;
  const separateReturn = filingStatusOf(inputs) === "married_filing_separately";
  const resolution = resolveMustFile(decisionByKey, {
    explicitKey: MUST_FILE_5805_KEY,
    fallbacks: mustFileFallbacks(inputs, separateReturn),
  });
  /* "If the California AGI shown on your 2024 California tax return is more than $150,000 ..." (part-ii-computing-the-required-annual-payment::b02). */
  const agi = numberFact(factByKey.get(PRIOR_YEAR_KEYS.caAgi));
  const answers = resolution.value === true ? answersOf(inputs, separateReturn) : undefined;
  return {
    mustFile: { "form-5805": resolution },
    missingInputs: { "form-5805": answers ? required(inputs, answers) : [] },
    priorYearCaTax: numberFact(factByKey.get(PRIOR_YEAR_KEYS.caTax)),
    priorYearSafeHarborRate:
      agi === undefined ? undefined : agi > (separateReturn ? 75000 : 150000) ? 1.1 : 1,
    form5805: answers,
  };
}

function numberFact(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}
