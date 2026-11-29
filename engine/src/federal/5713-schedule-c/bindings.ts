/*
 * Schedule C (Form 5713), Tax Effect of the International Boycott Provisions,
 * for an individual. The arithmetic is in lines.ts; the method, the factor and
 * the Schedule B totals come from the family (family.ts), the line 3a shares
 * from the tax-effect fact, and the benefits from the Form 5713 report and the
 * forms they sit on (Form 1116, Form 8873). Line 2 reaches Form 1116 lines 12
 * and 34 and Schedule 3 line 1 (federal/1116/copies.ts, credit.ts).
 * MANUAL EDIT: hand-written.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../defineForm.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { creditBeforeBoycott } from "../1116/credit.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import { factorText } from "../5713-schedule-a/lines.js";
import type { ScheduleBColumnTotals } from "../5713-schedule-b/totals.js";
import { line6eFromCopies } from "../5713/lines.js";
import type { Form8873FilingInfo } from "../8873/filingInfo.js";
import { namesOnReturn } from "../returnNames.js";
import type {
  BoycottBenefits,
  Form5713ScheduleCAnswers,
  Form5713ScheduleCFilingInfo,
} from "./filingInfo.js";
import {
  creditReductionLines,
  extraterritorialLines,
  icDiscLines,
  subpartFLines,
  type CreditReductionLines,
} from "./lines.js";
import type { Form5713ScheduleC } from "./types.js";

/* Line 2a(1) reads Form 1116's slots; line 6a reads Form 8873's. */
type Info = Form5713ScheduleCFilingInfo & Form1116FilingInfo & Form8873FilingInfo;
type Rule = (form: FormAccessor<unknown>, info: Info) => unknown;
type Bindings = Partial<{ [K in keyof Form5713ScheduleC]: BindingFn<Form5713ScheduleC, Info, K> }>;
type Answers = Form5713ScheduleCAnswers;

/* A line the answers fill: the form-wide gap, else the answers' own rule. */
function answered(
  read: (answers: Answers, form: FormAccessor<unknown>, info: Info) => unknown,
): Rule {
  return (form, info) => {
    if (info.form5713ScheduleCGap !== undefined) return unsupported(info.form5713ScheduleCGap);
    const answers = info.form5713ScheduleC;
    return answers === undefined ? undefined : read(answers, form, info);
  };
}

const byFactor = (answers: Answers) => answers.method === "boycott_factor";
const bySchedule = (answers: Answers) => answers.method === "specific_attribution";

/* Schedule A line 3, every copy added (family.ts): a gap's reason as a gap, a wait as blank. */
function withFactor<T>(answers: Answers, use: (factor: number) => T): T | Unsupported | undefined {
  const { factor } = answers;
  if (typeof factor === "string") return unsupported(factor);
  return factor === undefined ? undefined : use(factor);
}

/* Schedule B line o, every copy added (federal/5713-schedule-b/totals.ts). */
function withTotals<T>(
  answers: Answers,
  use: (totals: ScheduleBColumnTotals) => T,
): T | Unsupported | undefined {
  const { totals } = answers;
  if (typeof totals === "string") return unsupported(totals);
  return totals === undefined ? undefined : use(totals);
}

/*
 * Line 2a: "Complete if you checked box 1a above and answered 'Yes' to the
 * question on line 7d, Form 5713" (irs-5713-schc-form-2025::sec::face-page-1::b01).
 *
 * DECISION (2026-11-29, by the author, 5713-schedule-c-1): line 2a(1) is Form
 * 1116 line 33, the credit after the line 20 limit. The schedule's
 * instructions say "Enter the amount from line 30, Part IV, of Form 1116"
 * (irs-5713-schc-form-2025::sec::line-2a-1::b01) and "enter the reduction on
 * line 32, Part IV" (line-2a-3::b01), the numbering of the 2018 form, where
 * line 30 added the categories before the limit. The 2025 Form 1116
 * instructions say "multiply the credit otherwise allowable by the
 * international boycott factor ... and enter the result on Form 1116, line 34"
 * (irs-1116-inst-2025::sec::line-12-2::b05), and line 35 subtracts line 34
 * from line 33 (irs-1116-face-2025::sec::face-part-iv::b01). The engine
 * follows Form 1116, where the reduction is entered, because only line 33
 * makes line 2a(4) equal Form 1116 line 35.
 */
function factorCredit(answers: Answers, form: FormAccessor<unknown>, info: Info) {
  if (!byFactor(answers) || !answers.benefits.foreignTaxCredit) return undefined;
  const credit = creditBeforeBoycott(form, info);
  if (typeof credit !== "number") return credit;
  return withFactor(answers, (factor) => creditReductionLines(credit, factor));
}

const creditLine = (pick: (lines: CreditReductionLines) => number): Rule =>
  answered((answers, form, info) => pickFrom(factorCredit(answers, form, info), pick));

/* The factor on a line the factor method fills, once that line applies. */
const factorWhen = (applies: (answers: Answers) => boolean): Rule =>
  answered((answers) => (applies(answers) ? withFactor(answers, factorText) : undefined));

/* Line 2b: line o, column (4); Form 1116 line 12 takes each category's part (federal/1116/copies.ts). */
function attributableTaxes(answers: Answers) {
  if (!bySchedule(answers) || !answers.benefits.foreignTaxCredit) return undefined;
  return withTotals(answers, (totals) => roundDollars(totals.foreignTaxes));
}

/* Line 3a: line 7b Yes, the factor method; the shares are stated (Form 5471's work). */
const cfcByFactor = (answers: Answers) =>
  byFactor(answers) && answers.benefits.controlledForeignCorporation === true;

function subpartF(answers: Answers) {
  const { cfcTotalIncomeShare, cfcIncludedIncomeShare } = answers.taxEffect;
  if (!cfcByFactor(answers)) return undefined;
  if (cfcTotalIncomeShare === undefined || cfcIncludedIncomeShare === undefined) return undefined;
  return withFactor(answers, (factor) =>
    subpartFLines(cfcTotalIncomeShare, cfcIncludedIncomeShare, factor),
  );
}

/* Line 4a: line 7c Yes, the factor method; line 4a(1) is Form 5713 line 6c's stated share. */
const icDiscByFactor = (answers: Answers) => byFactor(answers) && answers.benefits.icDisc === true;

function icDisc(answers: Answers) {
  const share = answers.benefits.icDiscDeferralShare;
  if (!icDiscByFactor(answers) || share === undefined) return undefined;
  return withFactor(answers, (factor) => icDiscLines(share, factor));
}

/* A Schedule B total on line 3b or 4b, rounded, when its benefit applies. */
const scheduleBTotal = (
  applies: (benefits: BoycottBenefits) => boolean,
  pick: (totals: ScheduleBColumnTotals) => number | undefined,
): Rule =>
  answered((answers) =>
    bySchedule(answers) && applies(answers.benefits)
      ? withTotals(answers, (totals) => roundDollars(pick(totals)))
      : undefined,
  );

/* Line 6: line 7j Yes; always the factor (other-requirements::b01). Form 8873's gap is a gap here. */
const extraterritorialApplies = (answers: Answers) => answers.benefits.extraterritorial === true;

function extraterritorial(answers: Answers, info: Info) {
  const answer = answers.benefits.extraterritorial;
  if (typeof answer === "string") return unsupported(answer);
  if (answer !== true) return undefined;
  const line49 = line6eFromCopies(info.form8873Copies ?? []);
  if (typeof line49 === "string") return unsupported(line49);
  if (line49 === undefined) return undefined;
  return withFactor(answers, (factor) => extraterritorialLines(line49, factor));
}

/* A line of a group: the group's gap or wait, else the picked number. */
function pickFrom<T extends object>(
  group: T | Unsupported | undefined,
  pick: (lines: T) => number,
): unknown {
  if (group === undefined || isUnsupported(group)) return group;
  return pick(group as T);
}

const isUnsupported = (value: object): value is Unsupported => "unsupported" in value;

const blank: Rule = () => undefined;

const bindings: Record<string, Rule> = {
  // The header: the names on the return and the taxpayer's SSN, as on Form 5713.
  "0.header.name": (_, info) => namesOnReturn(info),
  "0.header.identifying_number": (_, info) =>
    info.taxpayerSSN === undefined ? undefined : SSN.format(info.taxpayerSSN),
  // Line 1 (face-page-1::b01): the method fact, one for every operation (other-requirements::b01).
  "0.line.1a_boycott_factor_method": answered((answers) => byFactor(answers) || undefined),
  "0.line.1b_specifically_attributable_method": answered(
    (answers) => bySchedule(answers) || undefined,
  ),
  "0.line.2a1_foreign_tax_credit_before_adjustment": creditLine((lines) => lines.line2a1),
  "0.line.2a2_boycott_factor": factorWhen(
    (answers) => byFactor(answers) && answers.benefits.foreignTaxCredit,
  ),
  "0.line.2a3_foreign_tax_credit_reduction": creditLine((lines) => lines.line2a3),
  "0.line.2a4_adjusted_foreign_tax_credit": creditLine((lines) => lines.line2a4),
  "0.line.2b_specifically_attributable_amount": answered(attributableTaxes),
  "0.line.3a1_prorated_cfc_total_income": answered((answers) =>
    pickFrom(subpartF(answers), (lines) => lines.line3a1),
  ),
  "0.line.3a2_prorated_cfc_included_income": answered((answers) =>
    pickFrom(subpartF(answers), (lines) => lines.line3a2),
  ),
  "0.line.3a3_line_3a1_minus_3a2": answered((answers) =>
    pickFrom(subpartF(answers), (lines) => lines.line3a3),
  ),
  "0.line.3a4_boycott_factor": factorWhen(cfcByFactor),
  "0.line.3a5_subpart_f_boycott_income": answered((answers) =>
    pickFrom(subpartF(answers), (lines) => lines.line3a5),
  ),
  "0.line.3b_specifically_attributable_amount": scheduleBTotal(
    (benefits) => benefits.controlledForeignCorporation === true,
    (totals) => totals.subpartFIncome,
  ),
  "0.line.4a1_prorated_section_995_amount": answered((answers) =>
    pickFrom(icDisc(answers), (lines) => lines.line4a1),
  ),
  "0.line.4a2_boycott_factor": factorWhen(icDiscByFactor),
  "0.line.4a3_ic_disc_boycott_income": answered((answers) =>
    pickFrom(icDisc(answers), (lines) => lines.line4a3),
  ),
  "0.line.4b_specifically_attributable_amount": scheduleBTotal(
    (benefits) => benefits.icDisc === true,
    (totals) => totals.icDiscIncome,
  ),
  // Line 5 needs "Yes" on Form 5713 line 7i, a foreign sales corporation; an individual is not one (section 922(a)).
  "0.line.5a1_fsc_income_amounts": blank,
  "0.line.5a2_boycott_factor": blank,
  "0.line.5a3_exempt_fsc_boycott_income": blank,
  "0.line.5b_specifically_attributable_amount": blank,
  "1.line.6a_form_8873_line_49_amount": answered((answers, _, info) =>
    pickFrom(extraterritorial(answers, info), (lines) => lines.line6a),
  ),
  "1.line.6b_boycott_factor": factorWhen(extraterritorialApplies),
  "1.line.6c_qualifying_foreign_trade_income_reduction": answered((answers, _, info) =>
    pickFrom(extraterritorial(answers, info), (lines) => lines.line6c),
  ),
};

export function register(): void {
  defineForm<Form5713ScheduleC, Info>("form-5713-schedule-c", {
    bindings: bindings as Bindings,
  });
}
