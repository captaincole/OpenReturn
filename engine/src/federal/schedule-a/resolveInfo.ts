import {
  GAMBLING_KEYS,
  getNoncashGiftFacts,
  ITEMIZED_OTHER_KEYS,
  MORTGAGE_CREDIT_KEYS,
  MORTGAGE_KEYS,
} from "../../facts/index.js";
import {
  missingInputs,
  num,
  resolveMustFile,
  text,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { impairmentRelatedWorkExpenses } from "../2106/impairment.js";
import { additionalSheetsGap, netQualifiedDisasterLoss } from "../4684/lines.js";
import { resolve4684Info } from "../4684/resolveInfo.js";
import { giftDeduction, giftsOfTheYear, noncashGiftsTotal } from "../8283/lines.js";
import { giftTermsOf } from "../8283/reductions.js";
import { form8283Answers } from "../8283/substantiation.js";
import { mortgageCreditReduction, type MortgageCreditReduction } from "../8396/resolveInfo.js";
import { receivedOnReturn } from "../passThrough/receipts.js";
import type { ScheduleAFilingInfo } from "./filingInfo.js";
import { giftLimitAnswers, giftLimitInputs } from "./giftCategories.js";
import { line8Answers, line8bAnswers } from "./line8Inputs.js";
import { stateIncomeTaxAnswers, stateLocalIncomeTaxPaid } from "./stateIncomeTax.js";

/*
 * irs-1040sa-inst-2025::sec::line-8::b03: interest is deductible on up to
 * $750,000 of qualifying debt taken out after December 15, 2017 ($375,000
 * married filing separately), $1,000,000 ($500,000) for earlier loans.
 */
const POST_2017_DEBT_LIMIT = 750000;
const PRE_2018_DEBT_LIMIT = 1000000;
const LIMIT_DATE = { year: 2017, month: 12, day: 15 };

/* MM/DD/YYYY as the Form 1098 prints box 3, or YYYY-MM-DD; false when missing or unreadable. */
function originatedOnOrBefore(date: string | undefined, cutoff: typeof LIMIT_DATE): boolean {
  if (date === undefined) return false;
  const iso = date.includes("-");
  const parts = date
    .trim()
    .split(iso ? "-" : "/")
    .map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return false;
  const [month, day, year] = (iso ? [parts[1], parts[2], parts[0]] : parts) as [
    number,
    number,
    number,
  ];
  if (year !== cutoff.year) return year < cutoff.year;
  if (month !== cutoff.month) return month < cutoff.month;
  return day <= cutoff.day;
}

/*
 * irs-1040sa-inst-2025::sec::line-8a::b01: line 8a takes the Form 1098 interest
 * and points unless a limit applies; then Pub. 936 figures the deductible part,
 * which the engine does not model. The outstanding principal (box 2) says
 * whether the limit applies: within it the interest; over it the line waits
 * (`limited`); between the two limits the origination date decides, so it is
 * asked when missing.
 */
interface MortgageLimit {
  interest: number | undefined;
  limited: boolean;
  /* Box 3 is needed: the principal is over the post-2017 limit and within the earlier one. */
  originationDateNeeded: boolean;
}

export function mortgageInterestWithinLimit(
  inputs: ResolverInputs,
  interestAndPoints: number | undefined,
  principal: number | undefined,
): MortgageLimit {
  const none = { interest: undefined, limited: false, originationDateNeeded: false };
  if (interestAndPoints === undefined) return none;
  /* No interest (a renter's 0) has no debt to limit: the line is 0 with no principal. */
  if (interestAndPoints <= 0)
    return { interest: interestAndPoints, limited: false, originationDateNeeded: false };
  if (principal === undefined) return none;
  const separate =
    inputs.decisionByKey.get("decisions.scope.filing_status") === "married_filing_separately";
  const share = separate ? 2 : 1;
  const originated = text(inputs, MORTGAGE_KEYS.originationDateForm1098);
  const earlierLoan = originatedOnOrBefore(originated, LIMIT_DATE);
  const limit = (earlierLoan ? PRE_2018_DEBT_LIMIT : POST_2017_DEBT_LIMIT) / share;
  const inBand =
    principal > POST_2017_DEBT_LIMIT / share && principal <= PRE_2018_DEBT_LIMIT / share;
  if (principal <= limit)
    return { interest: interestAndPoints, limited: false, originationDateNeeded: false };
  return {
    interest: undefined,
    limited: !(inBand && originated === undefined),
    originationDateNeeded: inBand && originated === undefined,
  };
}

/*
 * Line 8a with Form 8396: the deductible interest less Form 8396 line 3
 * (irs-1040sa-inst-2025::sec::line-8a::b02), even when part of line 3 carries
 * forward (irs-8396-form-2025::sec::line-3::b01). The line waits while the
 * certificate is not recorded. Line 3 more than the 1098 interest (the
 * certificate's loan is reported elsewhere) is a gap, and so is an unsupported line 3.
 */
interface CreditedInterest {
  interest: number | undefined;
  waits: boolean;
  gap?: string;
}

const CREDIT_OVER_INTEREST =
  "Form 8396 line 3 is more than the Form 1098 interest on line 8a; the instructions take the credit off line 8a only, so a person splits it.";

function lessMortgageCredit(
  interest: number | undefined,
  credit: MortgageCreditReduction,
): CreditedInterest {
  if (interest === undefined) return { interest, waits: false };
  if (credit.gap) return { interest: undefined, waits: true, gap: credit.gap };
  if (credit.waits) return { interest: undefined, waits: true };
  const amount = credit.amount ?? 0;
  if (amount > interest) return { interest: undefined, waits: true, gap: CREDIT_OVER_INTEREST };
  return { interest: interest - amount, waits: false };
}

/*
 * Form 4684 line 15 when it is a net qualified disaster loss
 * (irs-1040sa-inst-2025::sec::net-qualified-disaster-loss-reporting::b01), and
 * whether one is possible while the totals wait: an event marked qualified.
 */
function disasterLoss(inputs: ResolverInputs) {
  const form4684 = resolve4684Info(inputs);
  const filed = form4684.mustFile?.["form-4684"]?.value === true;
  const facts = filed ? (form4684.casualtyEvents ?? []) : [];
  const events = facts.map((fact) => fact.event);
  const amount = netQualifiedDisasterLoss(events);
  const possible =
    amount === undefined ? events.some((event) => event.qualifiedDisasterLoss) : amount > 0;
  // MANUAL EDIT: a Section B gap holds line 16 too, which takes lines 32 and 38b (4684/receivers.ts).
  const sectionBGap = filed ? form4684.form4684SectionB?.gap : undefined;
  const gap = additionalSheetsGap(events) ?? sectionBGap;
  return { amount, possible, gap, factKeys: facts.map((fact) => fact.factKey) };
}

/* The standard deduction with a net qualified disaster loss; undefined while the loss waits. */
function increasedStandardMode(
  files: boolean | undefined,
  itemizeDecision: unknown,
  loss: ReturnType<typeof disasterLoss>,
): boolean | undefined {
  if (files !== true || itemizeDecision !== "standard" || !loss.possible) return false;
  return loss.amount === undefined ? undefined : true;
}

/*
 * Schedule A files when the return itemizes (decisions.itemize_vs_standard), or
 * when set explicitly, or with a net qualified disaster loss: a filer who does
 * not itemize claims the increased standard deduction on it
 * (irs-1040sa-inst-2025::sec::other-itemized-deductions::b01).
 */
function scheduleAMustFile(
  decisionByKey: ResolverInputs["decisionByKey"],
  loss: ReturnType<typeof disasterLoss>,
) {
  return resolveMustFile(decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_a",
    fallbacks: [
      {
        rule: "fallback: decisions.itemize_vs_standard = itemized",
        value: decisionByKey.get("decisions.itemize_vs_standard") === "itemized",
        triggeredByDecisionKeys: ["decisions.itemize_vs_standard"],
      },
      {
        rule: `fallback: net qualified disaster loss $${loss.amount ?? "?"} (Form 4684 line 15)`,
        value: loss.possible,
        triggeredByFactKeys: loss.factKeys,
      },
    ],
  });
}

/* An itemizer answers these once; 0 is an answer. Blank lines would hide a deduction. */
function itemizerAnswers(
  inputs: ResolverInputs,
  mortgage: MortgageLimit,
  credit: MortgageCreditReduction,
): string[] {
  const interestForm1098 = num(inputs, MORTGAGE_KEYS.interestForm1098);
  return missingInputs({
    "medical.expenses_total": num(inputs, "medical.expenses_total"),
    /* Line 5a's income taxes, unless the general sales taxes are elected instead. */
    ...(inputs.decisionByKey.get(ELECT_GENERAL_SALES_TAX) === true
      ? {}
      : stateIncomeTaxAnswers(inputs)),
    "state_local_tax.real_estate": num(inputs, "state_local_tax.real_estate"),
    "state_local_tax.personal_property": num(inputs, "state_local_tax.personal_property"),
    [MORTGAGE_KEYS.interestForm1098]: interestForm1098,
    /* The 1098's box 2: needed with its interest, for the acquisition-debt limit. */
    ...((interestForm1098 ?? 0) > 0
      ? {
          [MORTGAGE_KEYS.outstandingPrincipalForm1098]: num(
            inputs,
            MORTGAGE_KEYS.outstandingPrincipalForm1098,
          ),
        }
      : {}),
    /* Box 3 decides the limit for a loan between $750,000 and $1,000,000. */
    ...(mortgage.originationDateNeeded
      ? { [MORTGAGE_KEYS.originationDateForm1098]: undefined }
      : {}),
    /* Form 8396 line 3 comes off line 8a: the certificate is needed with a credit to use. */
    ...(credit.waits ? { [MORTGAGE_CREDIT_KEYS.certificate]: undefined } : {}),
    ...line8bAnswers(inputs),
    "charitable.cash": num(inputs, "charitable.cash"),
    ...giftsOtherThanCashAnswers(inputs),
    /* Form 8283 with the gifts lines 12 and 13 deduct: each gift as its own fact. */
    ...form8283Answers(inputs),
    /* After the line 12 answers: a gift whose donee is not sorted is listed even when its deduction is known. */
    ...giftLimitAnswers(inputs),
    "charitable.carryover": num(inputs, "charitable.carryover"),
    ...generalSalesTaxAnswers(inputs),
  });
}

/*
 * Line 12 (irs-1040sa-inst-2025::sec::line-12::b01–b02): when any noncash gift
 * fact of the year exists (a gift of an earlier year listed for its carryover
 * is line 13's), the gifts are every noncash gift of the year and the line is
 * the total of their deductions (Form 8283 column (h), federal/8283/lines.ts);
 * the single total `charitable.noncash` is then not read, so no gift counts
 * twice. With no gift facts, the line is that total. Before the AGI limits,
 * which the binding applies (giftLimits.ts).
 */
function giftsOtherThanCash(inputs: ResolverInputs): number | undefined {
  const gifts = giftsOfTheYear(getNoncashGiftFacts(inputs.facts));
  if (gifts.length === 0) return num(inputs, "charitable.noncash");
  return noncashGiftsTotal(gifts, giftTermsOf(inputs));
}

/* The line's answers: each gift whose deduction waits, or the single total. */
function giftsOtherThanCashAnswers(inputs: ResolverInputs): Record<string, unknown> {
  const gifts = giftsOfTheYear(getNoncashGiftFacts(inputs.facts));
  if (gifts.length === 0) return { "charitable.noncash": num(inputs, "charitable.noncash") };
  const terms = giftTermsOf(inputs);
  return Object.fromEntries(gifts.map((gift) => [gift.factKey, giftDeduction(gift.gift, terms)]));
}

const GENERAL_SALES_TAX = "state_local_tax.general_sales_tax";
const ELECT_GENERAL_SALES_TAX = "decisions.itemized.elect_general_sales_tax";

/*
 * Line 5a: income taxes or, by election, general sales taxes; not both
 * (irs-1040sa-inst-2025::sec::line-5a::b01). The election is asked once a
 * general sales tax amount is stated, and the amount once the election is made.
 */
function generalSalesTaxAnswers(inputs: ResolverInputs): Record<string, unknown> {
  const amount = num(inputs, GENERAL_SALES_TAX);
  const election = inputs.decisionByKey.get(ELECT_GENERAL_SALES_TAX);
  return {
    ...(amount !== undefined ? { [ELECT_GENERAL_SALES_TAX]: election } : {}),
    ...(election === true ? { [GENERAL_SALES_TAX]: amount } : {}),
  };
}

export function resolveScheduleAInfo(inputs: ResolverInputs): ScheduleAFilingInfo {
  const { decisionByKey } = inputs;
  const loss = disasterLoss(inputs);
  const resolution = scheduleAMustFile(decisionByKey, loss);
  const increasedStandardDeduction = increasedStandardMode(
    resolution.value,
    decisionByKey.get("decisions.itemize_vs_standard"),
    loss,
  );
  const interestForm1098 = num(inputs, MORTGAGE_KEYS.interestForm1098);
  const principalForm1098 = num(inputs, MORTGAGE_KEYS.outstandingPrincipalForm1098);
  const mortgage = mortgageInterestWithinLimit(inputs, interestForm1098, principalForm1098);
  const credit = mortgageCreditReduction(inputs);
  const credited = lessMortgageCredit(mortgage.interest, credit);
  const line8 = line8Answers(inputs);
  return {
    mustFile: { "schedule-a": resolution },
    /* The increased standard deduction prints no itemized line, so it asks none of their answers. */
    missingInputs: {
      "schedule-a":
        increasedStandardDeduction === false ? itemizerAnswers(inputs, mortgage, credit) : [],
    },
    medicalDentalExpenses: num(inputs, "medical.expenses_total"),
    stateLocalIncomeTaxPaid: stateLocalIncomeTaxPaid(inputs),
    generalSalesTaxElection: decisionByKey.get(ELECT_GENERAL_SALES_TAX) as boolean | undefined,
    generalSalesTaxPaid: num(inputs, GENERAL_SALES_TAX),
    realEstateTaxes: num(inputs, "state_local_tax.real_estate"),
    personalPropertyTaxes: num(inputs, "state_local_tax.personal_property"),
    mortgageInterestForm1098: credited.interest,
    /* A loan the line 8 box names is for Pub. 936, like one over the limit: the comparison leaves it to the CPA. */
    mortgageInterestWaits:
      (interestForm1098 !== undefined && mortgage.interest === undefined) ||
      credited.waits ||
      line8.mixedUseGap !== undefined,
    mortgageCreditGap: credited.gap,
    ...line8,
    mortgageInterestNotForm1098: num(inputs, MORTGAGE_KEYS.interestNotForm1098),
    pointsNotForm1098: num(inputs, MORTGAGE_KEYS.pointsNotForm1098),
    giftsCashCheck: num(inputs, "charitable.cash"),
    passThroughCharitable: receivedOnReturn(inputs, "schedule_a_line_11"),
    giftsOtherThanCash: giftsOtherThanCash(inputs),
    giftsCarryover: num(inputs, "charitable.carryover"),
    giftLimits: giftLimitInputs(inputs),
    netQualifiedDisasterLoss: loss.amount,
    disasterLossGap: loss.gap,
    increasedStandardDeduction,
    gamblingLosses: num(inputs, GAMBLING_KEYS.losses),
    otherTaxes: num(inputs, ITEMIZED_OTHER_KEYS.otherTaxes),
    otherTaxesDescription: text(inputs, ITEMIZED_OTHER_KEYS.otherTaxesDescription),
    ...impairmentRelatedWorkExpenses(
      inputs,
      num(inputs, ITEMIZED_OTHER_KEYS.impairmentRelatedWorkExpenses),
    ),
  };
}
