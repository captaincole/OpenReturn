/*
 * The Schedule 2 lines that read facts and no other form: line 4's exemption
 * boxes, lines 13, 14, 15, 17g to 17k, 17m and 17o. resolveSchedule2Info
 * (filingInfoResolvers.ts) spreads the result into the filing info and adds
 * its must-file answer to the form's other senders.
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
import { factsInCategory, missingInputs, type ResolverInputs } from "../../resolverInputs.js";
import { inRecapturePeriod, TAX_YEAR } from "../8874/lines.js";
import { newMarketsFactsOf } from "../8874/resolveInfo.js";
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
