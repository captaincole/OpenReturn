import {
  CA_RESIDENCY_FACT_KEYS,
  CA_SEPARATE_RETURN_SPOUSE_KEYS,
  caCaliforniaAmountKey,
  caScheduleCaAdditionKey,
  isDividendFactKey,
  isEmployerPlanDistribution,
  isInterestFactKey,
  isRetirementDistributionFactKey,
  isStatutoryEmployeeW2,
  isW2FactKey,
  OTHER_INCOME_KEYS,
  readCaResidencyFact,
  type CaStatedAmountLine,
  type RetirementDistributionFactValue,
  type W2FactValue,
} from "../../../facts/index.js";
import { resolveRetirementSlots } from "../../../federal/1040/retirementSlots.js";
import { resolve3903Info } from "../../../federal/3903/resolveInfo.js";
import { resolve4797Info } from "../../../federal/4797/resolveInfo.js";
import { resolve8889Info } from "../../../federal/8889/resolveInfo.js";
import { resolveScheduleCInfo } from "../../../federal/schedule-c/resolveInfo.js";
import { resolveScheduleDInfo } from "../../../federal/schedule-d/resolveInfo.js";
import { resolveScheduleEInfo } from "../../../federal/schedule-e/resolveInfo.js";
import { resolveScheduleFInfo } from "../../../federal/schedule-f/resolveInfo.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import {
  californiaFilingStatusOf,
  factsInCategory,
  filingStatusOf,
  missingInputs,
  num,
  resolveMustFile,
  sumInvestmentBox,
  sumW2Box,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { asFullYearResident } from "../540nr/californiaForms.js";
import { files540NR } from "../540nr/mustFile.js";
import { untaxedDistributions } from "../5870a/copies.js";
import { resolveHsaEarnings } from "../schedule-ca/hsaEarnings.js";
import { resolveScheduleCaInfo } from "../schedule-ca/resolveInfo.js";
import { californiaAmounts, interestAdjustments } from "../schedule-ca/statedAdjustments.js";
import { resolveScheduleD540NRInfo } from "../schedule-d-540nr/resolveInfo.js";
import { militaryPayAnswer } from "../schedule-p-540nr/returnAnswers.js";
import { resolveScheduleRCaInfo } from "../schedule-r-ca/resolveInfo.js";
import { nonresidentAllYear } from "./figuredColumnE.js";
import type { ScheduleCa540NRFilingInfo } from "./filingInfo.js";

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;

function retirementTaxable(inputs: ResolverInputs, employerPlan: boolean): boolean {
  return factsInCategory(inputs, "retirement")
    .filter((row) => isRetirementDistributionFactKey(row.key))
    .map((row) => row.value as RetirementDistributionFactValue)
    .some(
      (form) => isEmployerPlanDistribution(form) === employerPlan && (form.box2a ?? form.box1) > 0,
    );
}

/*
 * Line 1a: the W-2 wages. A statutory employee's W-2 box 1 is Schedule C
 * income, not line 1a wages (facts/kinds/statutoryEmployee.ts), so it asks
 * line 3 instead.
 */
const wagesOnLine1a = (inputs: ResolverInputs) =>
  factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => row.value as W2FactValue)
    .filter((w2) => !isStatutoryEmployeeW2(w2))
    .some((w2) => (w2.box1 ?? 0) !== 0);

const above0 = (amount: number | undefined) => (amount ?? 0) > 0;

/*
 * Line 1h: Form 1040 line 1h (disability pay before the minimum retirement
 * age, corrective distributions, excess deferrals, Form 3903's excess
 * reimbursement), the employer HSA contribution of column C, or a stated
 * column C amount (movingExpenses.ts).
 */
function otherEarnedIncome(inputs: ResolverInputs): boolean {
  const { slots } = resolveRetirementSlots(inputs);
  return (
    above0(slots.disabilityPensionWages) ||
    above0(slots.correctiveDistributionWages) ||
    above0(slots.excessDeferralWages) ||
    above0(resolve3903Info(inputs).movingReimbursementExcess) ||
    above0(resolve8889Info(inputs).hsaEmployerContributions) ||
    above0(num(inputs, caScheduleCaAdditionKey("1h")))
  );
}

/* Lines 2b and 3b: HSA interest or dividends that column C adds (schedule-ca/hsaEarnings.ts). */
function hsaEarningsAbove0(inputs: ResolverInputs, part: "interest" | "dividends"): boolean {
  const earnings = resolveHsaEarnings(inputs).caHsaEarnings;
  return earnings !== undefined && earnings !== "waits" && earnings[part] > 0;
}

/* Schedule 1 lines 8g to 8v that one stated amount fills. */
const STATED_OTHER_INCOME: ReadonlyArray<[CaStatedAmountLine, readonly string[]]> = [
  ["b8g", [OTHER_INCOME_KEYS.alaskaPermanentFundDividends]],
  ["b8h", [OTHER_INCOME_KEYS.juryDutyPay]],
  ["b8i", [OTHER_INCOME_KEYS.prizesAndAwards]],
  ["b8j", [OTHER_INCOME_KEYS.hobbyIncome]],
  ["b8k", [OTHER_INCOME_KEYS.stockOptions]],
  ["b8l", [OTHER_INCOME_KEYS.personalPropertyRental]],
  ["b8m", [OTHER_INCOME_KEYS.olympicMedalsAndPrizes]],
  ["b8q", [OTHER_INCOME_KEYS.ableTaxableDistributions]],
  ["b8r", [OTHER_INCOME_KEYS.scholarshipsNotOnW2]],
  [
    "b8t",
    [OTHER_INCOME_KEYS.nonqualifiedPensionInW2Box1, OTHER_INCOME_KEYS.nonqualifiedPensionNotOnW2],
  ],
  ["b8u", [OTHER_INCOME_KEYS.inmateWagesInW2Box1, OTHER_INCOME_KEYS.inmateWagesNotOnW2]],
  ["b8v", [OTHER_INCOME_KEYS.digitalAssetIncome]],
];

const statedOtherIncome = (inputs: ResolverInputs): Array<[CaStatedAmountLine, boolean]> =>
  STATED_OTHER_INCOME.map(([line, keys]) => [
    line,
    keys.some((key) => (num(inputs, key) ?? 0) !== 0),
  ]);

/*
 * The lines whose column E the form asks for: a document or a schedule on the
 * return puts an amount on the line's column A. A line with a column D amount
 * that no entry here names is a gap (columns.ts), never a silent 0. The
 * lines the instructions figure are not asked in their case
 * (figuredColumnE.ts): lines 4b, 5b and 18 of a nonresident all year, and
 * line 15, which takes the ratio of lines 3 and 6.
 */
function linesAsked(
  inputs: ResolverInputs,
  interestAddition: number | undefined,
): CaStatedAmountLine[] {
  const nonresident = nonresidentAllYear(
    readCaResidencyFact(inputs.facts, "taxpayer"),
    readCaResidencyFact(inputs.facts, "spouse"),
    filingStatusOf(inputs) === "married_filing_jointly",
  );
  const untaxedTrust = untaxedDistributions(inputs);
  const scheduleRColumnE = resolveScheduleRCaInfo(inputs).scheduleRCaColumnE;
  const asked: Array<[CaStatedAmountLine, boolean]> = [
    ["1a", wagesOnLine1a(inputs)],
    // Line 1e: dependent care benefits in W-2 box 10 (Form 2441 line 26).
    ["1e", sumW2Box(inputs, "box10") > 0],
    ["1h", otherEarnedIncome(inputs)],
    [
      "2b",
      sumInvestmentBox(inputs, "box1", isInterestFactKey) +
        sumInvestmentBox(inputs, "box3", isInterestFactKey) >
        0 ||
        hsaEarningsAbove0(inputs, "interest") ||
        // Tax-exempt interest that California taxes (column C).
        above0(interestAddition),
    ],
    [
      "3b",
      sumInvestmentBox(inputs, "box1a", isDividendFactKey) > 0 ||
        hsaEarningsAbove0(inputs, "dividends"),
    ],
    ["4b", !nonresident && retirementTaxable(inputs, false)],
    ["5b", !nonresident && retirementTaxable(inputs, true)],
    [
      "7a",
      files(resolveScheduleDInfo(inputs), "schedule-d") ||
        sumInvestmentBox(inputs, "box2a", isDividendFactKey) > 0 ||
        files(resolveScheduleD540NRInfo(inputs), "schedule-d-540nr"),
    ],
    [
      "b3",
      files(resolveScheduleCInfo(inputs), "schedule-c") && scheduleRColumnE?.b3?.kind !== "amount",
    ],
    ["b4", files(resolve4797Info(inputs), "form-4797")],
    ["b5", files(resolveScheduleEInfo(inputs), "schedule-e")],
    ["b6", files(resolveScheduleFInfo(inputs), "schedule-f")],
    // Section B lines 8g to 8v: a stated amount on the Schedule 1 line.
    ...statedOtherIncome(inputs),
    // Section B line 8z: an untaxed trust accumulation distribution (FTB 5870A Purpose).
    ["b8z", !Array.isArray(untaxedTrust) && untaxedTrust.amount > 0],
    // Section C line 18: a 1099-INT box 2 penalty, charged while a resident or not.
    ["c18", !nonresident && sumInvestmentBox(inputs, "box2", isInterestFactKey) > 0],
  ];
  return asked.filter(([, isAsked]) => isAsked).map(([line]) => line);
}

/*
 * Part III line 30: "If your filing status is married/RDP filing separately
 * and your spouse itemizes, enter the amount from line 29 (even if the
 * standard deduction is larger)"
 * (ca-540nr-sched-ca-inst-2025::sec::line-30-amount-from-line-29-or-standard-deduction::b01;
 * schedule-ca/standardDeduction.ts), so a separate return asks it.
 */
function separateReturnAnswer(inputs: ResolverInputs): Record<string, unknown> {
  if (californiaFilingStatusOf(inputs) !== "married_filing_separately") return {};
  const key = CA_SEPARATE_RETURN_SPOUSE_KEYS.spouseItemizes;
  const answer = inputs.factByKey.get(key);
  return { [key]: typeof answer === "boolean" ? answer : undefined };
}

/* The answers the schedule reads: each person's Part I answers, the column E amounts asked, and Schedule CA (540)'s. */
function requiredAnswers(
  inputs: ResolverInputs,
  asked: CaStatedAmountLine[],
  amounts: Partial<Record<CaStatedAmountLine, number>>,
) {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const residency = {
    [CA_RESIDENCY_FACT_KEYS.taxpayer]: readCaResidencyFact(inputs.facts, "taxpayer"),
    ...(joint
      ? { [CA_RESIDENCY_FACT_KEYS.spouse]: readCaResidencyFact(inputs.facts, "spouse") }
      : {}),
  };
  const columnE = Object.fromEntries(
    asked.map((line) => [caCaliforniaAmountKey(line), amounts[line]]),
  );
  const asResident = resolveScheduleCaInfo(asFullYearResident(inputs)).missingInputs?.[
    "schedule-ca"
  ];
  return [
    ...missingInputs({
      ...residency,
      ...columnE,
      ...separateReturnAnswer(inputs),
      // Line 1a column B and the AGI limits (militaryPay.ts).
      ...militaryPayAnswer(inputs),
    }),
    ...(asResident ?? []),
  ];
}

/*
 * ca-540nr-sched-ca-inst-2025::sec::purpose::b01: the schedule gives the
 * California taxable income of Form 540NR (lines 14, 16, 18, 32 and 35 take it),
 * so it files with Form 540NR.
 */
export function resolveScheduleCa540NRInfo(inputs: ResolverInputs): ScheduleCa540NRFilingInfo {
  const with540NR = files540NR(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_ca_540nr",
    fallbacks: [
      {
        rule: `fallback: files with Form 540NR (${with540NR})`,
        value: with540NR,
        triggeredByDecisionKeys: [
          "decisions.scope.must_file_540nr",
          "decisions.scope.ca_residency",
        ],
      },
    ],
  });
  const filed = resolution.value === true;
  const interest = interestAdjustments(inputs);
  const amounts = californiaAmounts(inputs, interest);
  const asked = filed ? linesAsked(inputs, interest.caStatedAmounts.additions["2b"]) : [];
  // E allocates all of line 2b. Ask once C is known, even if box 1 is also present.
  const ready = interest.caExemptInterestWaits ? asked.filter((line) => line !== "2b") : asked;
  return {
    mustFile: { "schedule-ca-540nr": resolution },
    missingInputs: { "schedule-ca-540nr": filed ? requiredAnswers(inputs, ready, amounts) : [] },
    caResidencyTaxpayer: readCaResidencyFact(inputs.facts, "taxpayer"),
    caResidencySpouse: readCaResidencyFact(inputs.facts, "spouse"),
    californiaAmounts: amounts,
    californiaAmountLinesAsked: asked,
  };
}
