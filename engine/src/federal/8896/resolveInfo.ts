import { getGeneralBusinessCreditFacts } from "../../facts/index.js";
import { lowSulfurDieselCreditFigures } from "../../facts/kinds/activitiesOnReturn.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { k1EntitiesWithRoute } from "../passThrough/receipts.js";
import type { LowSulfurDieselFigures } from "./figures.js";
import type { Form8896FilingInfo, PassThroughLowSulfurCredits } from "./filingInfo.js";
import { line7Of } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8896";

/* Form 3800 Part III line 1m, Form 8896 (3800/rows.ts), and its source form as a stated credit names it. */
export const FORM_3800_LINE = "1m";
const SOURCE_FORM = "8896";

/*
 * The K-1 detail of box 15 (Form 1065) or box 13 (Form 1120-S) code AI
 * (federal/passThrough).
 *
 * DECISION (2026-11-27, by the author): line 7 takes the K-1 code AI, not
 * code P. Text A, Form 8896 (Rev. December 2019) line 7: "Schedule K-1 (Form
 * 1065) ... box 15 (code P); Schedule K-1 (Form 1120-S) ... box 13 (code P)"
 * (irs-8896-form-2025::sec::line-7::b01). Text B, the 2025 K-1 instructions:
 * "Code AI. Low sulfur diesel fuel production credit. Report this amount on
 * Form 8896; or Form 3800, Part III, line 1m" (irs-1065k1-inst-2025::sec::box-15-credits::b10),
 * and code P is now "Unused investment credit from the qualifying advanced coal
 * project credit ... Report this amount on Form 3468" (box-15-credits::b07).
 * The engine follows text B: the K-1's own instructions name its codes, and
 * the 2019 form names the code of an older K-1.
 */
export const K1_LOW_SULFUR_DETAIL = "low_sulfur_diesel";

const K1_AMOUNT_GAP =
  "A K-1 reports the low sulfur diesel fuel production credit (code AI) with no amount; the entity's statement gives it, and the K-1 fact does not hold it.";

/*
 * A stated Form 3800 line 1m credit that names no pass-through entity can only
 * be the taxpayer's own production, which lines 1 to 6 figure from the
 * facility fact and which lowers a deduction (section 280C(d)).
 */
export const STATED_OWN_GAP =
  "A Form 3800 line 1m credit is stated with no pass-through entity. The taxpayer's own low sulfur diesel credit is figured on Form 8896 lines 1 to 6 from the facility (a low sulfur diesel fact), because it also lowers a deduction (section 280C(d)): state the facility instead.";

/*
 * A cooperative's apportioned credit is included in the patron's section 45H(a)
 * credit (usc-26-2025::sec::s45h::f-2) and reduces the patron's deductions under
 * section 280C(d) (unlike a partnership or S corporation K-1 credit, where the
 * entity reduces its own deductions). A stated Form 3800 line 1m credit does
 * not reduce a deduction, and if a non-spouse facility elected out under
 * section 45H(g) for the taxable year no section 45H(a) credit is determined.
 */
export const COOP_DEDUCTION_GAP =
  "A Form 3800 line 1m credit allocated by a cooperative (passThroughEin) is included in the patron's section 45H(a) credit (section 45H(f)(2)(B)) and must reduce the patron's deductions under section 280C(d), which a stated Form 3800 credit does not model.";

export const COOP_ELECTED_OUT_GAP =
  "A Form 3800 line 1m credit allocated by a cooperative (passThroughEin) cannot be claimed when a non-spouse low sulfur diesel facility elects not to claim the credit for the taxable year under section 45H(g), which bars any section 45H(a) credit including cooperative patron allocations under section 45H(f)(2)(B).";

const OTHER_FORM_GAP =
  "A credit is stated on Form 3800 Part III line 1m with a source form other than Form 8896, and Form 3800 does not place it.";

export const isJointForBusinesses = (inputs: ResolverInputs) => {
  const status = filingStatusOf(inputs);
  return status === undefined || status === "married_filing_jointly";
};

/* The return's own figures, placed after the credits before Form 8896; every resolver that reads them calls this one function. */
export const lowSulfurDieselFiguresOf = (inputs: ResolverInputs): LowSulfurDieselFigures =>
  lowSulfurDieselCreditFigures(inputs.facts, isJointForBusinesses(inputs));

/*
 * Line 7: "Enter total low sulfur diesel fuel production credits from:
 * Schedule K-1 (Form 1065) ...; Schedule K-1 (Form 1120-S) ...; and Form
 * 1099-PATR ... box 12 ..., or other notice of credit allocation"
 * (irs-8896-form-2025::sec::line-7::b01). The K-1 items, and each stated Form
 * 3800 line 1m credit that names its entity (a cooperative's notice; the
 * engine reads no Form 1099-PATR). Undefined with none; the gap of the first
 * credit the engine cannot place.
 *
 * DECISION (2026-11-27, by the author): each pass-through credit rounds before
 * line 7 adds. Text A, the Form 1040 instructions: "If you have to add two or
 * more amounts to figure the amount to enter on a line, include cents when
 * adding the amounts and round off only the total" (irs-1040-inst-2025::sec::rounding-off-to-whole::b01).
 * Text B, line 8: "report this amount on Form 3800, Part III, line 1m"
 * (irs-8896-form-2025::sec::face-page-1::b01), where an aggregate "from more
 * than one pass-through entity" is broken down "by the EIN of the pass-through
 * entity ... in Part V" (irs-3800-inst-2025::sec::part-v-3::b01), one
 * whole-dollar amount for each K-1. The engine follows text B, as Forms 8846,
 * 6478 and 8820 do (docs/rule-decisions.md row A96), so line 8 equals Form
 * 3800 line 1m.
 */
export function passThroughLowSulfurCreditsOf(
  inputs: ResolverInputs,
): PassThroughLowSulfurCredits | undefined {
  const k1 = k1EntitiesWithRoute(inputs, "form_3800")
    .filter(({ item }) => item.detail === K1_LOW_SULFUR_DETAIL)
    .map(({ item }) => item.amount);
  const stated = getGeneralBusinessCreditFacts(inputs.facts)
    .map((fact) => fact.value)
    .filter((value) => value.line === FORM_3800_LINE);
  if (k1.length === 0 && stated.length === 0) return undefined;
  if (k1.some((amount) => amount === undefined)) return { gap: K1_AMOUNT_GAP };
  if (stated.some((value) => value.passThroughEin === undefined)) return { gap: STATED_OWN_GAP };
  if (stated.some((value) => value.sourceForm !== SOURCE_FORM)) return { gap: OTHER_FORM_GAP };
  if (stated.length > 0) {
    return {
      gap: lowSulfurDieselFiguresOf(inputs).electedOut ? COOP_ELECTED_OUT_GAP : COOP_DEDUCTION_GAP,
    };
  }
  return { amount: line7Of(k1.map((amount) => amount ?? 0)) };
}

/*
 * Who files: a small business refiner with a claimed facility on the return
 * ("Use lines 1 through 6 to figure any low sulfur diesel fuel production
 * credit from your own trade or business", irs-8896-form-2025::sec::specific-instructions::b01).
 * A facility that fails the small business refiner tests, or that the refiner
 * elects out of, has no credit and does not file it. A taxpayer whose only
 * source is a partnership, S corporation or cooperative is "not required to
 * complete or file this form" and "can report this credit directly on line 1m
 * in Part III of Form 3800" (purpose-of-form::b01): a K-1 alone does not file
 * it. The explicit decision still wins; with it true, line 7 holds the
 * pass-through credits.
 */
export function resolve8896Info(inputs: ResolverInputs): Form8896FilingInfo {
  const figures = lowSulfurDieselFiguresOf(inputs);
  const ownCredit =
    (figures.factKeys.length > 0 && !figures.ineligible) || figures.malformedKeys.length > 0;
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${figures.factKeys.length} claimed low sulfur diesel facility fact(s) of the taxpayer's own refinery${figures.ineligible ? ", not a small business refiner's certified facility" : ""}`,
        value: ownCredit,
        triggeredByFactKeys: [...figures.factKeys, ...figures.malformedKeys],
      },
    ],
  });
  const filed = { mustFile: { "form-8896": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-8896": [] } };
  return {
    ...filed,
    missingInputs: { "form-8896": [...figures.malformedKeys] },
    form8896: {
      ownCredit: figures.factKeys.length > 0 && !figures.ineligible,
      lines: figures.lines,
      gap: figures.gap,
      line7: passThroughLowSulfurCreditsOf(inputs),
    },
  };
}
