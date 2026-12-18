/*
 * Schedule 2's resolver. schedule2OwnLines reads the lines that read facts and
 * no other form: line 4's exemption boxes, lines 13, 14, 15, 17g to 17k, 17m
 * and 17o. resolveSchedule2Info (at the end) spreads that result into the
 * filing info and adds its must-file answer to the form's other senders.
 */

import {
  ADDITIONAL_TAX_KEYS,
  getNonemployeeCompensationFacts,
  isMiscIncomeFactKey,
  isW2FactKey,
  readAdditionalTaxAnswers,
  readSelfEmploymentTaxAnswers,
  type AdditionalTaxAnswers,
  type MiscIncomeFactValue,
  type W2FactValue,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import {
  factsInCategory,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { resolve4137Info } from "../4137/resolveInfo.js";
import { resolve4255Info } from "../4255/resolveInfo.js";
import { form8959OrForm4563ReachesSchedule2 } from "../4563/receivers.js";
import { form4970ReachesSchedule2, resolve4970Info } from "../4970/resolveInfo.js";
import { scheduleTwoNeededForEarlyDistributions } from "../5329/resolveInfo.js";
import { resolve6251Info } from "../6251/resolveInfo.js";
import { resolve8611Info } from "../8611/resolveInfo.js";
import { form8611ReachesSchedule2 } from "../8611/results.js";
import { form8621Feeds } from "../8621/totals.js";
import { form8697ReachesSchedule2, resolve8697Info } from "../8697/resolveInfo.js";
import { resolve8828Info } from "../8828/resolveInfo.js";
import { form8866ReachesSchedule2, resolve8866Info } from "../8866/resolveInfo.js";
import { inRecapturePeriod, TAX_YEAR } from "../8874/lines.js";
import { newMarketsFactsOf } from "../8874/resolveInfo.js";
import { healthAccountsReachSchedule2 } from "../8889/schedule2.js";
import { resolve8919Info } from "../8919/resolveInfo.js";
import { cleanVehicleSchedules } from "../8936/resolveInfo.js";
import { resolve8960Info } from "../8960/resolveInfo.js";
import { resolve8962Info } from "../8962/resolveInfo.js";
import { form965AReachesSchedule2 } from "../965-a/receivers.js";
import { resolveScheduleHInfo } from "../schedule-h/resolveInfo.js";
import { resolveScheduleSEInfo } from "../schedule-se/resolveInfo.js";
import type { Schedule2FilingInfo } from "./filingInfo.js";
import { installmentInterestAsks } from "./installmentInterest.js";
import { lineFourExemptions, type LineFourExemptions } from "./lineFour.js";
import {
  deferredTaxInterest,
  excessBenefitsTax,
  excessParachuteTax,
  expatriatedStockCompensationTax,
  fractionalInterestRecaptureTax,
  nonresidentIncomeTax,
  section409ATax,
  section457ATax,
  uncollectedTaxOnW2,
  wholeDollarTotal,
} from "./lines.js";

/*
 * W-2 box 12 codes (irs-w2w3-inst-2025::sec::form-w-2-reference-guide-for-box-12-codes::b01):
 * A and B, uncollected social security or RRTA and Medicare tax on tips; M and N,
 * the same on group-term life insurance over $50,000 of a former employee; K, the
 * 20% excise tax on excess golden parachute payments; Z, income under a
 * nonqualified deferred compensation plan that fails section 409A.
 */
const UNCOLLECTED_TAX_CODES = new Set(["A", "B", "M", "N"]);
const EXCESS_PARACHUTE_CODE = "K";
const SECTION_409A_CODE = "Z";

/* The figured lines; each is blank (undefined) with nothing to report. */
export interface Schedule2StatedLines {
  line13?: number;
  line14?: number;
  line15?: number;
  line17g?: number;
  /* Blank while the section 409A interest waits (line17hWaits). */
  line17h?: number;
  line17hWaits?: boolean;
  line17i?: number;
  line17j?: number;
  line17k?: number;
  line17m?: number;
  line17o?: number;
  /* Line 17a: the stated childcare facilities recapture ("8882"), whole dollars. */
  childcareRecapture?: number;
  /* Line 17a: a Form 8874 investment has a 2025 recapture event (NMCR), which the engine does not figure. */
  newMarketsRecapture?: boolean;
  /* Line 17z: the stated other taxes, each [type, whole dollars]. */
  otherTaxes?: Array<[type: string, amount: number]>;
  /* Line 14 or 15 waits: an installment sale can owe it and its answer is not stated. */
  installmentWaits?: boolean;
}

export interface Schedule2OwnInfo {
  schedule2StatedLines: Schedule2StatedLines;
  /* Line 4's boxes; undefined while Schedule SE's must-file answer is open and a box depends on it. */
  schedule2LineFour?: LineFourExemptions;
}

/* Every W-2 box 12 entry on the return, both spouses' on a joint return. */
function box12Amounts(inputs: ResolverInputs, matches: (code: string) => boolean): number[] {
  return factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .flatMap((row) => (row.value as W2FactValue).box12 ?? [])
    .filter((entry) => matches(entry.code.toUpperCase()))
    .map((entry) => entry.amount);
}

/* Form 1099-MISC box 15, nonqualified deferred compensation (irs-1040-inst-2025::sec::line-17h::b01). */
function form1099MiscBox15(inputs: ResolverInputs): number[] {
  return inputs.facts
    .filter((row) => row.category === "other" && isMiscIncomeFactKey(row.key))
    .map((row) => (row.value as MiscIncomeFactValue).box15)
    .filter((amount): amount is number => typeof amount === "number" && amount !== 0);
}

/* Form 1099-NEC box 3, excess golden parachute payments (irs-1040-inst-2025::sec::line-17k::b01). */
function form1099NecBox3(inputs: ResolverInputs): number[] {
  return getNonemployeeCompensationFacts(inputs.facts)
    .map((form) => form.value.box3)
    .filter((amount): amount is number => typeof amount === "number" && amount !== 0);
}

/*
 * Line 17a item 3: "New markets credit (see Form 8874). Identify as "NMCR""
 * (irs-1040-inst-2025::sec::line-17a::b01). Form 8874 carries the recapture of
 * a 2025 event within the 7 years as a gap (federal/8874/lines.ts).
 */
function newMarketsRecapture(inputs: ResolverInputs): boolean {
  return newMarketsFactsOf(inputs).some(({ value }) => {
    const event = value.recaptureEventOn;
    return (
      event !== undefined &&
      event.startsWith(`${TAX_YEAR}-`) &&
      inRecapturePeriod(value.notice.box7InvestmentDate, event)
    );
  });
}

/* Lines 17a (8882) and 17z (the others), in whole dollars; 17z drops a zero. */
function listedLines(answers: AdditionalTaxAnswers) {
  const others = (answers.otherTaxes ?? [])
    .map((tax): [string, number] => [tax.type, roundDollars(tax.amount)])
    .filter(([, amount]) => amount !== 0);
  return {
    childcareRecapture: roundDollars(answers.childcareFacilityRecapture),
    otherTaxes: others.length > 0 ? others : undefined,
  };
}

const whenListed = <T>(items: readonly T[] | undefined): readonly T[] | undefined =>
  items !== undefined && items.length > 0 ? items : undefined;

/*
 * The income under a plan that fails section 409A: W-2 box 12 code Z and Form
 * 1099-MISC box 15, each amount. Form 540 line 63 reads it too.
 */
export const section409AIncome = (inputs: ResolverInputs): number[] => [
  ...box12Amounts(inputs, (code) => code === SECTION_409A_CODE),
  ...form1099MiscBox15(inputs),
];

/* Lines 17h and 17k from the documents, and whether line 17h waits for its interest. */
function documentLines(inputs: ResolverInputs, interest: number | undefined) {
  const income409A = section409AIncome(inputs);
  const codeK = box12Amounts(inputs, (code) => code === EXCESS_PARACHUTE_CODE);
  const necPayments = form1099NecBox3(inputs);
  const has409A = income409A.length > 0;
  const hasParachute = codeK.length > 0 || necPayments.length > 0;
  return {
    line13: uncollectedTaxOnW2(box12Amounts(inputs, (code) => UNCOLLECTED_TAX_CODES.has(code))),
    line17h:
      has409A && interest !== undefined ? section409ATax(sum(...income409A), interest) : undefined,
    line17hWaits: has409A && interest === undefined,
    line17k: hasParachute ? excessParachuteTax(sum(...codeK), sum(...necPayments)) : undefined,
  };
}

function filesFrom(anyAmount: boolean, lineFour: LineFourExemptions | undefined) {
  if (anyAmount || lineFour?.anyBox === true) return true;
  return lineFour === undefined ? undefined : false;
}

/*
 * The lines from facts, the must-file answer they give (true when a line has an
 * amount, a box is checked, or line 14, 15 or 17h waits; undefined while line 4
 * waits for Schedule SE), and the answers they wait for.
 */
export function schedule2OwnLines(
  inputs: ResolverInputs,
  scheduleSEFiles: boolean | undefined,
): { info: Schedule2OwnInfo; files: boolean | undefined; missing: string[] } {
  const answers = readAdditionalTaxAnswers(inputs.facts);
  const fromDocuments = documentLines(inputs, answers.section409AInterest);
  const obligations = whenListed(answers.deferredTaxObligations);
  const nonresident = whenListed(answers.nonresidentIncome);
  const stated: Schedule2StatedLines = {
    ...fromDocuments,
    line14: wholeDollarTotal(
      answers.residentialLotInterest === undefined ? [] : [answers.residentialLotInterest],
    ),
    line15: obligations && deferredTaxInterest(obligations),
    line17g:
      answers.fractionalInterestRecapture &&
      fractionalInterestRecaptureTax(answers.fractionalInterestRecapture),
    line17i: answers.section457A && section457ATax(answers.section457A),
    line17j:
      answers.excessBenefits === undefined ? undefined : excessBenefitsTax(answers.excessBenefits),
    line17m:
      answers.expatriatedStockCompensation === undefined
        ? undefined
        : expatriatedStockCompensationTax(answers.expatriatedStockCompensation),
    line17o: nonresident && nonresidentIncomeTax(nonresident),
    ...listedLines(answers),
    newMarketsRecapture: newMarketsRecapture(inputs) || undefined,
  };
  const lineFour = lineFourExemptions(readSelfEmploymentTaxAnswers(inputs.facts), scheduleSEFiles);
  const amounts = Object.values(stated).filter((value) => typeof value === "number");
  /* Lines 14 and 15 wait for their answer when an installment sale can owe one. */
  const installmentAsks = installmentInterestAsks(inputs);
  const installmentWaits = Object.values(installmentAsks).some((value) => value === undefined);
  const anyAmount =
    amounts.some((value) => value !== 0) ||
    stated.line17hWaits === true ||
    stated.newMarketsRecapture === true ||
    stated.otherTaxes !== undefined ||
    installmentWaits;
  return {
    info: {
      schedule2StatedLines: { ...stated, installmentWaits: installmentWaits || undefined },
      schedule2LineFour: lineFour,
    },
    files: filesFrom(anyAmount, lineFour),
    missing: missingInputs({
      [ADDITIONAL_TAX_KEYS.section409AInterest]: stated.line17hWaits ? undefined : true,
      ...installmentAsks,
    }),
  };
}

/*
 * Default: required when Schedule SE (line 4, either spouse's), Form 4137
 * (line 5), Form 8919 (line 6), Form 8959 (line 11), Form 8960 (line 12), Schedule H (line 9), Form 6251 (line 2) or
 * Form 8962 (line 1a) is filed, an early distribution owes the additional tax
 * (line 8), Form 8853 has an additional tax for lines 17e and 17f, Form 8697
 * or Form 8866 has look-back interest owed (line 17n), or Form
 * 4255 files (its line 3 columns (q) and (r) go on the return,
 * irs-4255-inst-2025::sec::lines-1-and-2::b02). While
 * none is filed and one is still undecided, Schedule 2 is undecided too. KNOWN
 * GAP: the resolver cannot see Form 6251 line 11 or Form 8962 line 29,
 * so a filed Form 6251 with no AMT, or a Form 8962 with no repayment, still files
 * Schedule 2 with 0 or blank lines.
 */
export function resolveSchedule2Info(inputs: ResolverInputs): Schedule2FilingInfo {
  const scheduleSE = resolveScheduleSEInfo(inputs);
  const scheduleSEFiles = scheduleSE.mustFile?.["schedule-se"]?.value;
  // Line 4's boxes and lines 13, 14, 15, 17g–17k, 17m and 17o (schedule2OwnLines above).
  const own = schedule2OwnLines(inputs, scheduleSEFiles);
  const feeders = [
    scheduleSEFiles,
    own.files,
    resolve4137Info(inputs).mustFile?.["form-4137"]?.value,
    resolve8919Info(inputs).mustFile?.["form-8919"]?.value,
    // Form 8959, or a Form 4563 gap on line 4 or 11 (federal/4563/receivers.ts), so it shows.
    form8959OrForm4563ReachesSchedule2(inputs),
    resolve8960Info(inputs).mustFile?.["form-8960"]?.value,
    resolveScheduleHInfo(inputs).mustFile?.["schedule-h"]?.value,
    resolve6251Info(inputs).mustFile?.["form-6251"]?.value,
    resolve8962Info(inputs).mustFile?.["form-8962"]?.value,
    // Form 8853 lines 9b and 13b (lines 17e and 17f), Form 8889 lines 17b and 21 (lines 17c and 17d).
    healthAccountsReachSchedule2(inputs),
    scheduleTwoNeededForEarlyDistributions(inputs),
    // A clean vehicle credit transferred to the dealer may be repaid on line 1b or 1c.
    cleanVehicleSchedules(inputs).repayment,
    // Form 8621 lines 16f, 23 and 24 (lines 17p, 17z and 17q).
    form8621Feeds(inputs).scheduleTwo,
    // Form 4970 line 28 (line 17l).
    form4970ReachesSchedule2(resolve4970Info(inputs)),
    // Form 8697 and Form 8866 net look-back interest owed, or a gap (line 17n).
    form8697ReachesSchedule2(resolve8697Info(inputs)),
    form8866ReachesSchedule2(resolve8866Info(inputs)),
    // Form 8828 line 23 (line 17b), when its facts allow a tax above 0.
    resolve8828Info(inputs).form8828ReachesSchedule2 === true,
    // Form 8611 line 14 (line 16), when a copy has a tax above 0, waits or has a gap.
    form8611ReachesSchedule2(resolve8611Info(inputs)),
    // Form 4255 line 3 columns (q) and (r) (lines 1d–1f, 1y, 17a, 17z, 19).
    resolve4255Info(inputs).mustFile?.["form-4255"]?.value,
    // Form 965-A Part II Totals, column (k) (line 20), a payment for 2025 or a gap.
    form965AReachesSchedule2(inputs),
  ];
  const required = feeders.some((value) => value === true);
  const open = !required && feeders.some((value) => value === undefined);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_2",
    fallbacks: open
      ? []
      : [
          {
            rule: "fallback: Schedule SE (line 4), Form 4137 (line 5), Form 8919 (line 6), Form 8959 (line 11), Form 8960 (line 12), Schedule H (line 9), Form 6251 (line 2), Form 8962 (line 1a), or an early distribution tax (line 8) is required, or Form 8853 has an additional tax (lines 17e and 17f), or a clean vehicle credit was transferred (lines 1b, 1c), or Form 4970 has a partial tax (line 17l), or Form 8697 or Form 8866 has look-back interest owed (line 17n), or Form 4255 is filed (lines 1d–1f, 1y, 17a, 17z, 19), or Form 965-A has a 2025 installment (line 20), or Form 8889 has an additional tax (lines 17c and 17d), or line 4 has an exemption box, or lines 13, 14, 15, 17g–17k, 17m or 17o have an amount",
            value: required,
          },
        ],
  });
  return {
    mustFile: { "schedule-2": resolution },
    missingInputs: { "schedule-2": own.missing },
    ...own.info,
  };
}
