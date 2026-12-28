import {
  FOREIGN_PARTNERSHIP_1099_OVERLAP_KEY,
  getGamblingWinningsFacts,
  getGovernmentPaymentsFacts,
  getNonemployeeCompensationFacts,
  getPaymentTransactionsFacts,
  isDividendFactKey,
  isMiscIncomeFactKey,
  isSocialSecurityFactKey,
  isTradeFactKey,
  isW2FactKey,
  SPOUSE_KEYS,
  type MiscIncomeFactValue,
  type SocialSecurityFactValue,
  type TradeFactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  hasW2,
  missingInputs,
  resolveMustFile,
  sumInvestmentBox,
  sumW2Box,
  text,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { hohChildNotDependent } from "../8332/headOfHousehold.js";
import { foreign1099OverlapAsked } from "../passThrough/foreign1099Overlap.js";
import { receivedAt, receivedOnReturnAt, routedOnReturn } from "../passThrough/receipts.js";
import { needsPub590AWorksheets } from "../schedule-1/pub590a.js";
import { resolveScheduleAInfo } from "../schedule-a/resolveInfo.js";
import { resolveScheduleDInfo } from "../schedule-d/resolveInfo.js";
import { eicQuestions, resolveEicLineInfo } from "../schedule-eic/eicAnswers.js";
import { askedAnswers, form1040Answers } from "./answers.js";
import { disabilityPensions } from "./disabilityPensions.js";
import type { Form1040FilingInfo } from "./filingInfo.js";
import { dividendSlots, interestSlots } from "./investmentSlots.js";
import { resolveRetirementSlots, retirementRows } from "./retirementSlots.js";
import { line1aQuestions, line1aWaits, w2WagesForLine1a } from "./wageLines.js";

/*
 * Line 2a takes an S corporation's tax-exempt interest
 * (irs-1120sk1-inst-2025::sec::box-16-items-affecting-shareholder-basis::b01).
 * Lines 2b, 3a and 3b take a K-1's interest and dividends
 * (irs-1041k1-inst-2025::sec::box-1-interest-income::b01, ::box-2a-ordinary-dividends::b01,
 * ::box-2b-qualified-dividends::b01). Undefined slots with no K-1.
 */
function resolvePassThroughSlots(inputs: ResolverInputs): Form1040FilingInfo {
  const routed = routedOnReturn(inputs);
  if (routed.length === 0) return {};
  return {
    // A foreign partnership's items wait while a Form 1099 may repeat them (foreign1099Overlap.ts).
    passThroughInterest: receivedOnReturnAt(inputs, routed, "interest_list"),
    passThroughOrdinaryDividends: receivedOnReturnAt(inputs, routed, "dividend_list"),
    passThroughQualifiedDividends: receivedOnReturnAt(inputs, routed, "qualified_dividends"),
    passThroughTaxExemptInterest: receivedAt(routed, "form_1040_line_2a"),
  };
}

function socialSecurityRows(inputs: ResolverInputs): SocialSecurityFactValue[] {
  return factsInCategory(inputs, "retirement")
    .filter((row) => isSocialSecurityFactKey(row.key))
    .map((row) => row.value as SocialSecurityFactValue);
}

/*
 * Line 25b (irs-1040-inst-2025::sec::line-25b-form-s-1099::b01): box 4 of each
 * Form 1099, SSA-1099 box 6. 1099-K box 4 is backup withholding to "include …
 * as tax withheld" (irs-1099k-form-2025::sec::instructions-for-payee::b03).
 * 1099-NEC, 1099-G and 1099-MISC box 4 are Form 1099 box 4s too, whether or
 * not the 1099-MISC belongs to a business. Form 1099-B and 1099-DA box 4 is
 * kept on each sale (irs-1099b-inst-2025::sec::box-4-federal-income-tax-withheld::b01).
 */
function form1099Withholding(
  inputs: ResolverInputs,
): Form1040FilingInfo["form1099FederalWithholding"] {
  const total = sum(
    sumInvestmentBox(inputs, "box4"),
    ...retirementRows(inputs).map((row) => row.box4),
    ...socialSecurityRows(inputs).map((row) => row.box6),
    ...getPaymentTransactionsFacts(inputs.facts).map((form) => form.value.box4),
    ...getNonemployeeCompensationFacts(inputs.facts).map((form) => form.value.box4),
    ...getGovernmentPaymentsFacts(inputs.facts).map((form) => form.box4),
    ...factsInCategory(inputs, "other")
      .filter((row) => isMiscIncomeFactKey(row.key))
      .map((row) => (row.value as MiscIncomeFactValue).box4),
    ...factsInCategory(inputs, "investment_income")
      .filter((row) => isTradeFactKey(row.key))
      .map((row) => (row.value as TradeFactValue).federalIncomeTaxWithheld),
  );
  return total > 0 ? (total as Form1040FilingInfo["form1099FederalWithholding"]) : undefined;
}

/* Line 25c (irs-1040-inst-2025::sec::line-25c-other-forms::b01): W-2G box 4. */
function w2gWithholding(inputs: ResolverInputs): Form1040FilingInfo["w2gFederalWithholding"] {
  const total = sum(...getGamblingWinningsFacts(inputs.facts).map((w2g) => w2g.box4));
  return total > 0 ? (total as Form1040FilingInfo["w2gFederalWithholding"]) : undefined;
}

/* 1040 inst. line 7a, Exception 1: without Schedule D, 1099-DIV box 2a goes to line 7a. */
function capitalGainDistributionsNoScheduleD(
  inputs: ResolverInputs,
): Form1040FilingInfo["capitalGainDistributionsNoScheduleD"] {
  if (resolveScheduleDInfo(inputs).mustFile?.["schedule-d"]?.value !== false) return undefined;
  const total = sumInvestmentBox(inputs, "box2a", isDividendFactKey);
  return total > 0
    ? (total as Form1040FilingInfo["capitalGainDistributionsNoScheduleD"])
    : undefined;
}

/*
 * DECISION (2026-12-28, 1040-5): a Form W-2 puts Form 1040 on the return, below the filing limit
 * too. "THEN file a return if your gross income was at least" $15,750 (single, under 65;
 * irs-1040-inst-2025::sec::chart-a-for-most-people::b01), but "Even if you don't have to file, you
 * should file a federal income tax return to get money back" when "You had federal income tax
 * withheld" (irs-pub-17-2025::sec::who-should-file::b01). The app prepares the return, and Cade
 * tells the person when the IRS does not require it. A recorded decision still wins. With no W-2
 * and no decision the form waits for the decision.
 */
function mustFileForm1040(inputs: ResolverInputs) {
  const w2Keys = factsInCategory(inputs, "wages")
    .map((row) => row.key)
    .filter(isW2FactKey);
  const w2Files = {
    rule: "a Form W-2 is recorded, so the return has Form 1040",
    value: true,
    triggeredByFactKeys: w2Keys,
  };
  return resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_federal",
    ...(w2Keys.length > 0 ? { fallbacks: [w2Files] } : {}),
  });
}

export function resolve1040Info(inputs: ResolverInputs): Form1040FilingInfo {
  const { decisionByKey, factByKey } = inputs;
  const filingStatus = filingStatusOf(inputs);
  const itemizeDecision = decisionByKey.get("decisions.itemize_vs_standard");
  const useItemizedDeductions =
    itemizeDecision === "itemized" ? true : itemizeDecision === "standard" ? false : undefined;
  const hasDigitalAssets = decisionByKey.get("decisions.scope.has_digital_assets") as
    boolean | undefined;
  const refundFullOverpaymentFederal = decisionByKey.get(
    "decisions.refund.refund_full_overpayment_federal",
  ) as boolean | undefined;
  const filesScheduleA = resolveScheduleAInfo(inputs).mustFile?.["schedule-a"]?.value === true;
  const ss = socialSecurityRows(inputs);
  const married =
    filingStatus === "married_filing_separately" || filingStatus === "married_filing_jointly";
  const livedApart = factByKey.get(SPOUSE_KEYS.livedApartAllYear) as boolean | undefined;
  const spouseItemizes = factByKey.get(SPOUSE_KEYS.itemizesSeparately) as boolean | undefined;
  const livedApartLastSix = factByKey.get(SPOUSE_KEYS.livedApartLastSixMonths) as
    boolean | undefined;
  const legallySeparated = factByKey.get(SPOUSE_KEYS.legallySeparatedApartAtYearEnd) as
    boolean | undefined;
  const earnedIncomeCredit = resolveEicLineInfo(inputs);
  const hohChild = hohChildNotDependent(inputs);
  const answers = form1040Answers(inputs);
  const retirement = resolveRetirementSlots(inputs);
  return {
    pub590aWorksheets: needsPub590AWorksheets(inputs),
    mustFile: { "form-1040": mustFileForm1040(inputs) },
    missingInputs: {
      "form-1040": missingInputs({
        "decisions.scope.filing_status": filingStatus,
        "decisions.scope.has_digital_assets": hasDigitalAssets,
        "decisions.refund.refund_full_overpayment_federal": refundFullOverpaymentFederal,
        // Line 12d: born before January 2, 1961 raises the standard deduction.
        "identity.dob": text(inputs, "identity.dob"),
        ...(filesScheduleA ? { "decisions.itemize_vs_standard": useItemizedDeductions } : {}),
        ...(married
          ? {
              [SPOUSE_KEYS.firstName]: text(inputs, SPOUSE_KEYS.firstName),
              [SPOUSE_KEYS.lastName]: text(inputs, SPOUSE_KEYS.lastName),
              [SPOUSE_KEYS.ssn]: text(inputs, SPOUSE_KEYS.ssn),
            }
          : {}),
        /*
         * Line 12d: on a joint return the spouse's age raises the standard deduction.
         * Sign Here: the spouse signs a joint return and enters an occupation.
         */
        ...(filingStatus === "married_filing_jointly"
          ? {
              [SPOUSE_KEYS.dob]: text(inputs, SPOUSE_KEYS.dob),
              [SPOUSE_KEYS.occupation]: text(inputs, SPOUSE_KEYS.occupation),
            }
          : {}),
        // Line 12b: an MFS spouse who itemizes makes the standard deduction zero.
        ...(filingStatus === "married_filing_separately"
          ? { [SPOUSE_KEYS.itemizesSeparately]: spouseItemizes }
          : {}),
        // Line 6b: the worksheet base for MFS depends on living apart all year.
        ...(filingStatus === "married_filing_separately" && ss.length > 0
          ? { [SPOUSE_KEYS.livedApartAllYear]: livedApart }
          : {}),
        // Page 1 box: asked of MFS only (married by definition); most HOH filers are unmarried.
        ...(filingStatus === "married_filing_separately" && livedApart !== true
          ? { [SPOUSE_KEYS.livedApartLastSixMonths]: livedApartLastSix }
          : {}),
        // Legal separation can still check the box when the 6-months answer is no.
        ...(filingStatus === "married_filing_separately" && livedApartLastSix === false
          ? { [SPOUSE_KEYS.legallySeparatedApartAtYearEnd]: legallySeparated }
          : {}),
        // Lines 1h and 5a: each disability pension came before the minimum retirement age, or after.
        ...Object.fromEntries(
          disabilityPensions(inputs).map((pension) => [
            pension.answerKey,
            pension.beforeMinimumRetirementAge,
          ]),
        ),
        // Lines 4b and 5b: the Roth IRA and annuity answers a 1099-R needs (retirementSlots.ts).
        ...retirement.questions,
        // Line 27a: asked only while the EIC is possible.
        ...eicQuestions(inputs, earnedIncomeCredit),
        // The head of household child's name: which child, when a released child is one choice.
        ...hohChild.question,
        // Line 1a: a W-2 with box 11 (wageLines.ts).
        ...line1aQuestions(inputs),
        // Lines 2b, 3a and 3b: a Form 1099 may repeat a foreign partnership's K-1 (foreign1099Overlap.ts).
        ...(foreign1099OverlapAsked(inputs, routedOnReturn(inputs))
          ? {
              [FOREIGN_PARTNERSHIP_1099_OVERLAP_KEY]: factByKey.get(
                FOREIGN_PARTNERSHIP_1099_OVERLAP_KEY,
              ),
            }
          : {}),
        // Line 36 and line 1i (answers.ts).
        ...askedAnswers(answers, refundFullOverpaymentFederal),
        // Line 12a: asked only with a sign that someone could claim a person (claimable-1).
        ...answers.claimableQuestion,
      }),
    },
    form1040Answers: answers,
    hohChildNotDependentName: hohChild.name,
    hasDigitalAssets,
    w2WagesTotal: w2WagesForLine1a(inputs),
    line1aWaits: line1aWaits(inputs),
    w2FederalWithholding: hasW2(inputs)
      ? (sumW2Box(inputs, "box2") as Form1040FilingInfo["w2FederalWithholding"])
      : undefined,
    ...dividendSlots(inputs),
    form1099FederalWithholding: form1099Withholding(inputs),
    w2gFederalWithholding: w2gWithholding(inputs),
    capitalGainDistributionsNoScheduleD: capitalGainDistributionsNoScheduleD(inputs),
    ...interestSlots(inputs),
    ...resolvePassThroughSlots(inputs),
    ...retirement.slots,
    socialSecurityBenefits:
      ss.length > 0
        ? (sum(
            ...ss.map((benefit) => benefit.box5),
          ) as Form1040FilingInfo["socialSecurityBenefits"])
        : undefined,
    livedApartFromSpouseAllYear: livedApart,
    livedApartFromSpouseLastSixMonths: livedApartLastSix,
    legallySeparatedApartAtYearEnd: legallySeparated,
    spouseItemizesSeparately: spouseItemizes,
    refundFullOverpaymentFederal,
    useItemizedDeductions,
    earnedIncomeCredit,
  };
}
