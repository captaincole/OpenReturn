import {
  ANNUALIZED_PERIODS,
  ESTIMATED_TAX_KEYS,
  FARMER_ESTIMATED_TAX_KEYS,
  getDatedWithholdingFacts,
  getEstimatedTaxPaymentFacts,
  isNewSpouseUnknown,
  isWaiverRequest,
  makeAnnualizedPeriodFactKey,
  PRIOR_YEAR_KEYS,
  type AnnualizedPeriodFactValue,
  type DatedAmountFact,
} from "../../facts/index.js";
import type { MustFileResolution } from "../../filingInfo.js";
import { roundDollars, sum } from "../../money.js";
import {
  filingStatusOf,
  missingInputs,
  num,
  resolveMustFile,
  type MustFileFallback,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { farmerTest, MUST_FILE_2210F_KEY, type FarmerTest } from "../2210-f/farmerTest.js";
import { countedDay, dayNumber, overpaymentDay, type DayNumber } from "./dates.js";
import type { Form2210Answers, Form2210FilingInfo } from "./filingInfo.js";
import type { DatedPayment } from "./penaltyWorksheet.js";

const BAD_DATE =
  "A payment or withholding date is not a calendar date (YYYY-MM-DD), so the payments cannot be placed in the Part III columns.";

/* Each dated fact on the day it counts, whole dollars; undefined when a date cannot be read. */
function datedPayments(facts: readonly DatedAmountFact[]): DatedPayment[] | undefined {
  const out: DatedPayment[] = [];
  for (const fact of facts) {
    const day = dayNumber(fact.value.date);
    if (day === undefined) return undefined;
    out.push({ day: countedDay(day), amount: roundDollars(fact.value.amount) });
  }
  return out;
}

function annualizedPeriods(inputs: ResolverInputs) {
  const keys = ANNUALIZED_PERIODS.map(makeAnnualizedPeriodFactKey);
  const values = keys.map((key) => inputs.factByKey.get(key) as AnnualizedPeriodFactValue);
  const stated = keys.filter((_, index) => values[index] !== undefined);
  return { keys, values, stated, complete: stated.length === keys.length };
}

/*
 * Who files (the flowchart on page 1; irs-2210-inst-2025::sec::who-must-file-form-2210::b01):
 * only with a box in Part II checked. A fact that can check a box turns the form
 * on: a waiver request (A, B), Schedule AI periods (C), withholding by date (D),
 * a joint return in 2024 or 2025 but not both (E). The form names its boxes in
 * filesOnlyWithAmountOn, so it leaves the return when no box ends up checked.
 */
function mustFileFallbacks(inputs: ResolverInputs): MustFileFallback[] {
  const waiver = inputs.factByKey.get(ESTIMATED_TAX_KEYS.waiverRequest);
  const periods = annualizedPeriods(inputs);
  const withholding = getDatedWithholdingFacts(inputs.facts);
  const joint2024 = inputs.factByKey.get(PRIOR_YEAR_KEYS.filedJointReturn);
  const joint2025 = filingStatusOf(inputs) === "married_filing_jointly";
  /* It goes with Form 1040, so a California return alone has none, and asks for no 2024 federal tax. */
  const files1040 = inputs.decisionByKey.get("decisions.scope.must_file_federal") !== false;
  const fallbacks = [
    {
      rule: "fallback: a request to waive the penalty (box A or B)",
      value: isWaiverRequest(waiver),
      triggeredByFactKeys: [ESTIMATED_TAX_KEYS.waiverRequest],
    },
    {
      rule: "fallback: Schedule AI periods are stated (box C)",
      value: periods.stated.length > 0,
      triggeredByFactKeys: periods.stated,
    },
    {
      rule: "fallback: withholding by date is stated (box D)",
      value: withholding.length > 0,
      triggeredByFactKeys: withholding.map((fact) => fact.key),
    },
    {
      rule: "fallback: a joint return for 2024 or 2025 but not both (box E)",
      value: typeof joint2024 === "boolean" && joint2024 !== joint2025,
      triggeredByFactKeys: [PRIOR_YEAR_KEYS.filedJointReturn],
    },
  ];
  return fallbacks.map((fallback) => ({ ...fallback, value: fallback.value && files1040 }));
}

function answers(
  inputs: ResolverInputs,
  payments: DatedPayment[],
  farmer: FarmerTest,
): Form2210Answers | undefined {
  const withholdingFacts = getDatedWithholdingFacts(inputs.facts);
  const datedWithholding = datedPayments(withholdingFacts);
  if (withholdingFacts.length > 0 && datedWithholding === undefined) return undefined;
  const returnFiledAndPaidOn = statedDay(inputs, ESTIMATED_TAX_KEYS.returnFiledAndPaidOn);
  const section1062IncomeDay = statedDay(inputs, FARMER_ESTIMATED_TAX_KEYS.section1062IncomeDate);
  if (returnFiledAndPaidOn === "bad date" || section1062IncomeDay === "bad date") return undefined;
  const noTwelveMonthReturn = inputs.factByKey.get(PRIOR_YEAR_KEYS.noTwelveMonthReturn) === true;
  const request = inputs.factByKey.get(ESTIMATED_TAX_KEYS.waiverRequest);
  const joint = inputs.factByKey.get(PRIOR_YEAR_KEYS.filedJointReturn);
  const periods = annualizedPeriods(inputs);
  const { federalTax, federalAgi } = PRIOR_YEAR_KEYS;
  return {
    estimatedPayments: payments,
    priorYearTax: noTwelveMonthReturn ? undefined : num(inputs, federalTax),
    priorYearAgi: noTwelveMonthReturn ? undefined : num(inputs, federalAgi),
    priorYearLeftToCpa:
      !noTwelveMonthReturn &&
      isNewSpouseUnknown((key) => inputs.factByKey.get(key), federalTax, federalAgi),
    noTwelveMonthReturn,
    noLiabilityFullYearResident: noTwelveMonthReturn ? noLiabilityException(inputs) : undefined,
    jointReturn2024: typeof joint === "boolean" ? joint : undefined,
    waiver: isWaiverRequest(request)
      ? { request, amount: num(inputs, ESTIMATED_TAX_KEYS.waiverAmount) }
      : undefined,
    datedWithholding: withholdingFacts.length > 0 ? datedWithholding : undefined,
    returnFiledAndPaidOn,
    section1062NetTaxLiability: num(inputs, FARMER_ESTIMATED_TAX_KEYS.section1062NetTaxLiability),
    section1062IncomeDay,
    annualizedPeriods: periods.complete ? periods.values : undefined,
    annualizedPeriodsIncomplete: periods.stated.length > 0 && !periods.complete,
    farmerTestWaits: farmer.waitingKeys.length > 0,
  };
}

const MUST_FILE_2210_KEY = "decisions.scope.must_file_2210";

/* A stated day ("YYYY-MM-DD"), undefined when not stated, "bad date" when it cannot be read. */
function statedDay(inputs: ResolverInputs, key: string): DayNumber | undefined | "bad date" {
  const stated = inputs.factByKey.get(key);
  if (stated === undefined) return undefined;
  const day = typeof stated === "string" ? dayNumber(stated) : undefined;
  return day === undefined ? "bad date" : day;
}

function noLiabilityException(inputs: ResolverInputs): boolean | undefined {
  const value = inputs.factByKey.get(PRIOR_YEAR_KEYS.noLiabilityFullYearResident);
  return typeof value === "boolean" ? value : undefined;
}

/*
 * "You won't have to pay the penalty or file this form if ... You had no tax
 * liability for 2024, you were a U.S. citizen or resident alien for the entire
 * year ..., and your 2024 tax return was (or would have been had you been
 * required to file) for a full 12 months"
 * (irs-2210-inst-2025::sec::exceptions-to-the-penalty::b01; usc-26-2025::sec::s6654::e-2).
 * Asked only with no 12-month 2024 return: with one, line 8 takes the 2024 tax.
 * The exception wins over the form's own decision, as the farmer test does.
 */
function exceptionApplies(inputs: ResolverInputs): MustFileResolution | undefined {
  const noReturn = inputs.factByKey.get(PRIOR_YEAR_KEYS.noTwelveMonthReturn) === true;
  if (!noReturn || noLiabilityException(inputs) !== true) return undefined;
  return {
    decisionKey: MUST_FILE_2210_KEY,
    value: false,
    derivation: {
      decidedBy: "engine",
      rule: "no 2024 tax liability, a U.S. citizen or resident alien all of 2024, and a 12-month 2024 tax year: no penalty and no Form 2210",
      triggeredByFactKeys: [
        PRIOR_YEAR_KEYS.noTwelveMonthReturn,
        PRIOR_YEAR_KEYS.noLiabilityFullYearResident,
      ],
      triggeredByDecisionKeys: [],
    },
  };
}

/*
 * A farmer or fisher files Form 2210-F, not Form 2210: "If you meet test 1 but
 * not test 2, use Form 2210-F ... If you don't meet test 1, use Form 2210"
 * (irs-2210-inst-2025::sec::exceptions-to-the-penalty::b02–b03). The farmer
 * test wins over this form's own decision, so the two never both file.
 */
function farmerFilesForm2210F(farmer: FarmerTest): MustFileResolution {
  return {
    decisionKey: MUST_FILE_2210_KEY,
    value: false,
    derivation: {
      decidedBy: "engine",
      rule: "a farmer or fisher (two-thirds of 2024 or 2025 gross income from farming or fishing) uses Form 2210-F, not Form 2210",
      triggeredByFactKeys: farmer.passingKeys,
      triggeredByDecisionKeys: farmer.byDecision ? [MUST_FILE_2210F_KEY] : [],
    },
  };
}

/* The answers the form waits on once it files. */
function required(
  inputs: ResolverInputs,
  form: Form2210Answers | undefined,
  farmer: FarmerTest,
): string[] {
  if (!form || form.priorYearLeftToCpa) return [];
  const periods = annualizedPeriods(inputs);
  const asked: Record<string, unknown> = {
    [PRIOR_YEAR_KEYS.filedJointReturn]: form.jointReturn2024,
    ...Object.fromEntries(farmer.waitingKeys.map((key) => [key, undefined])),
  };
  if (form.noTwelveMonthReturn) {
    asked[PRIOR_YEAR_KEYS.noLiabilityFullYearResident] = form.noLiabilityFullYearResident;
  } else {
    asked[PRIOR_YEAR_KEYS.federalTax] = form.priorYearTax;
    asked[PRIOR_YEAR_KEYS.federalAgi] = form.priorYearAgi;
  }
  if (form.waiver?.request === "part") asked[ESTIMATED_TAX_KEYS.waiverAmount] = form.waiver.amount;
  if (periods.stated.length > 0) {
    periods.keys.forEach((key, index) => (asked[key] = periods.values[index]));
    /* Schedule AI line 14 takes the section 1062 reduction from the periods that include the sale. */
    if (form.section1062NetTaxLiability !== undefined) {
      asked[FARMER_ESTIMATED_TAX_KEYS.section1062IncomeDate] = form.section1062IncomeDay;
    }
  }
  return missingInputs(asked);
}

export function resolve2210Info(inputs: ResolverInputs): Form2210FilingInfo {
  const paymentFacts = getEstimatedTaxPaymentFacts(inputs.facts);
  const overpayment = num(inputs, ESTIMATED_TAX_KEYS.priorYearOverpaymentApplied);
  const paid = sum(overpayment, ...paymentFacts.map((fact) => fact.value.amount));
  const estimatedTaxPaid =
    paymentFacts.length > 0 || overpayment !== undefined ? roundDollars(paid) : undefined;
  const farmer = farmerTest(inputs);
  const mustFile = farmer.isFarmer
    ? farmerFilesForm2210F(farmer)
    : (exceptionApplies(inputs) ??
      resolveMustFile(inputs.decisionByKey, {
        explicitKey: MUST_FILE_2210_KEY,
        fallbacks: mustFileFallbacks(inputs),
      }));
  const dated = datedPayments(paymentFacts);
  const overpaidOn = statedDay(inputs, ESTIMATED_TAX_KEYS.priorYearOverpaymentPaidOn);
  const payments = dated &&
    overpaidOn !== "bad date" && [
      ...(overpayment === undefined
        ? []
        : [{ day: overpaymentDay(overpaidOn), amount: roundDollars(overpayment) }]),
      ...dated,
    ];
  const form = mustFile.value === true && payments ? answers(inputs, payments, farmer) : undefined;
  return {
    mustFile: { "form-2210": mustFile },
    missingInputs: { "form-2210": required(inputs, form, farmer) },
    estimatedTaxPaid,
    form2210: form,
    form2210Gap: mustFile.value === true && form === undefined ? BAD_DATE : undefined,
  };
}
