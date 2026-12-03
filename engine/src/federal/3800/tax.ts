/*
 * Form 3800 Part II lines 7, 8, 10a, 10b and 14: the amounts of tax and of
 * other credits the return figures. Every function reads cross-form fields by
 * their full id.
 */

import { sumWhenAllKnown } from "../../lineAmount.js";
import { atLeast, numberOrBlank, sum, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { claimsByElection, foreignTaxCredit } from "../1116/credit.js";
import { isGap } from "../1116/lines.js";
import { dependentCareCreditGap } from "../2441/creditGap.js";
import type { AmtInfo } from "../6251/adjustments.js";
import { amtForeignTaxCreditOf } from "../6251/amtForeignTaxCredit.js";
import { amtGap } from "../6251/foreignTaxCredit.js";
import type { Form6765FilingInfo } from "../6765/filingInfo.js";
import { mortgageCreditGap } from "../8396/creditGap.js";
import type { PassiveLimitInfo } from "../8582-cr/filingInfo.js";
import type { Form8621FilingInfo } from "../8621/filingInfo.js";
import { form8621Amount } from "../8621/totals.js";
import { electricVehicleCreditGap } from "../8834/credit.js";
import { line6cFrom8839 } from "../8839/receivers.js";
import { homebuyerCreditGap } from "../8859/creditLimit.js";
import { nonrefundableCreditGap } from "../8863/credit.js";
import { creditGap } from "../8880/credit.js";
import { refuelingCreditGap, type Form8911CreditInfo } from "../8911/credit.js";
import { cleanVehicleCreditGap } from "../8936/credit.js";
import type { Form8936FilingInfo } from "../8936/filingInfo.js";
import { line6lGap } from "../8978/receivers.js";
import type { Cell } from "./cells.js";
import type { Form3800FilingInfo } from "./filingInfo.js";
import type { TaxInputs } from "./lines.js";
import { form1040Line16Of, schedule2Line1zOf, type RegularTaxInfo } from "./regularTax.js";

export type Accessor = { readonly [fieldId: string]: unknown };

/* Every slot Form 3800 reads; the passive credits read Form 8582-CR's (federal/8582-cr/form.ts). */
export type Form3800Info = Form3800FilingInfo &
  Form6765FilingInfo &
  Form8911CreditInfo &
  Form8936FilingInfo &
  Pick<Form8621FilingInfo, "form8621Totals"> &
  RegularTaxInfo &
  PassiveLimitInfo;

const files = (info: Form3800Info, formId: string) => info.mustFile?.[formId]?.value === true;

/*
 * Line 7 (irs-3800-inst-2025::sec::line-7::b01): Form 1040 line 16 and Schedule
 * 2 line 1z. "Don’t include any recapture of an education credit, any tax from
 * Form 8621": its section 1291 tax and the stated education credit recapture
 * ("ECR") are in line 16 (1040/taxAndCredits.ts). Nor "any triggering event
 * under section 965(i)": line 16's "965INC" amount (965-a/triggered.ts). The
 * deferred part is on Schedule 3 line 13d, not in line 16 or 1z. A gap in
 * either part is the gap here (regularTax.ts), never 0.
 */
export function line7Of(form: Accessor, info: Form3800Info): number | Unsupported | undefined {
  const tax = sumWhenAllKnown(form1040Line16Of(form, info), schedule2Line1zOf(form, info));
  if (typeof tax !== "number") return tax;
  const totals = info.form8621Totals;
  if (totals?.gap !== undefined) return unsupported(totals.gap);
  const pficTax = form8621Amount(totals, (amounts) => amounts.section1291Tax);
  const recapture = info.form1040Answers?.educationCreditRecapture;
  const triggered = info.section965Triggered?.tax;
  return atLeast(0, tax - sum(pficTax, recapture, typeof triggered === "number" ? triggered : 0));
}

/* Line 8: Form 6251 line 11; blank when Form 6251 does not file. A gap in line 11 is a gap here. */
export function line8Of(form: Accessor, info: Form3800Info): Cell | "waiting" {
  if (!files(info, "form-6251")) return undefined;
  const gap = amtGap(form, info);
  if (gap) return gap;
  const amt = numberOrBlank(form["form-6251.0.line.11_amt"]);
  return amt === undefined ? "waiting" : amt;
}

/*
 * Line 10b (line-10b::b01): Form 1040 line 19 and Schedule 3 lines 2 through
 * 4, 5a, 5b and 7, without the general business credit (6a), the credit for
 * prior-year minimum tax (6b) or Form 8912 (6k). Line 6e is reserved.
 */
const LINE_10B_CREDITS = [
  "form-1040.line.19",
  "schedule-3.0.line.2",
  "schedule-3.0.line.3",
  "schedule-3.0.line.4",
  "schedule-3.0.line.5a",
  "schedule-3.0.line.5b",
  "schedule-3.0.line.6c",
  "schedule-3.0.line.6d",
  "schedule-3.0.line.6f",
  "schedule-3.0.line.6g",
  "schedule-3.0.line.6h",
  "schedule-3.0.line.6i",
  "schedule-3.0.line.6j",
  "schedule-3.0.line.6l",
  "schedule-3.0.line.6m",
  "schedule-3.0.line.6z_amount",
] as const;

/*
 * Schedule 3 lines the engine does not compute while their form files (as Form
 * 8911 line 6b). Line 6l (Form 8978) is computed; its gap is line6lGap (3800-F15).
 */
const UNCOMPUTED_CREDITS: ReadonlyArray<[formId: string, line: string]> = [
  ["form-5695", "Schedule 3 line 5a (Form 5695 Part I, the residential clean energy credit)"],
];

function otherCreditsGap(form: Accessor, info: Form3800Info): string | undefined {
  const uncomputed = UNCOMPUTED_CREDITS.find(([formId]) => files(info, formId));
  if (uncomputed) return `Line 10b adds ${uncomputed[1]}, which the engine does not compute.`;
  const adoption = line6cFrom8839(form, info)?.value;
  const gaps = [
    dependentCareCreditGap(form, info),
    nonrefundableCreditGap(form, info)?.reason,
    creditGap(form, info)?.reason,
    typeof adoption === "object" ? adoption.reason : undefined,
    cleanVehicleCreditGap(form, info),
    mortgageCreditGap(form, info),
    homebuyerCreditGap(form, info),
    refuelingCreditGap(form, info),
    electricVehicleCreditGap(form, info),
    line6lGap(info),
  ];
  const found = gaps.find((reason) => reason !== undefined);
  return found === undefined
    ? undefined
    : `Line 10b adds a credit the engine cannot figure: ${found}`;
}

export function line10bOf(form: Accessor, info: Form3800Info): Cell {
  const reason = otherCreditsGap(form, info);
  if (reason !== undefined) return unsupported(reason);
  return sumOrBlank(...LINE_10B_CREDITS.map((id) => form[id]));
}

const FORM_6251_LINE_7 = "form-6251.0.line.7_tax_on_line_6";
const NO_FORM_6251 =
  "Line 14 is Form 6251 line 9, and Form 6251 does not file (decisions.scope.must_file_6251 is false, or no credit outside the specified credits files it).";

/*
 * Line 14, the tentative minimum tax: Form 6251 line 7 less the AMT foreign tax
 * credit, never below 0.
 *
 * DECISION (2026-11-25, by the author): line 14 is the tentative minimum tax
 * after the AMT foreign tax credit, also when Form 6251 leaves its line 8 blank.
 * - Form 3800 line 14: "Individuals. Enter the amount from Form 6251, line 9"
 *   (irs-3800-face-2025::sec::face-part-ii::b02); Form 6251 line 9 is line 7
 *   less line 8.
 * - Form 6251 instructions: "If the amount on line 10 is greater than or equal
 *   to the amount on line 7 ... Leave line 8 blank"
 *   (irs-6251-inst-2025::sec::line-8-alternative-minimum-tax-foreign-tax::b01).
 * The engine takes line 7 less the credit line 8 would hold, as Form 8801 line
 * 23 and Form 8911 line 8 do (docs/rule-decisions.md rows 12 and A14): one rule
 * for every credit that reads the tentative minimum tax.
 */
export function line14Of(form: Accessor, info: Form3800Info): Cell | "waiting" {
  if (!files(info, "form-6251")) return unsupported(NO_FORM_6251);
  const line7 = numberOrBlank(form[FORM_6251_LINE_7]);
  if (line7 === undefined) return "waiting";
  const credit = foreignTaxCredit(form, info);
  if (isGap(credit)) return credit;
  if (info.foreignTax?.taxesWaiting === true) return "waiting";
  if (claimsByElection(info)) return atLeast(0, line7 - sum(credit));
  if (!files(info, "form-1116")) return line7;
  // Form 6251 line 8: line 35 of the AMT Forms 1116, which Form 6251 figures (6251/amtForeignTaxCredit.ts).
  const amtCredit = amtForeignTaxCreditOf(form, info as unknown as AmtInfo);
  if (isGap(amtCredit)) return amtCredit;
  return amtCredit === undefined ? "waiting" : atLeast(0, line7 - amtCredit);
}

const SEPARATE_RETURN_GAP =
  "Line 13 has a special rule for a married person who files a separate return (section 38(c)(6)), and the instructions do not give its amount, so the engine does not figure the limit in Part II for this filing status.";

/*
 * Line 13 on a separate return: "See section 38(c)(6) for special rules that
 * apply to married couples filing separate returns"
 * (irs-3800-inst-2025::sec::line-13::b01). The library does not hold the
 * section, so the $25,000 on the form's face would be a guess here.
 */
export const separateReturnGap = (status: Form3800Info["filingStatus"]): Unsupported | undefined =>
  status === "married_filing_separately" ? unsupported(SEPARATE_RETURN_GAP) : undefined;

const SEPARATE_LIABILITY_GAP =
  "A carryover arose with another filing status or spouse, so on this joint return it is applied against the taxpayer's separate tax liability only: the joint tax times the taxpayer's share of the two spouses' taxes figured as separate returns (irs-3800-inst-2025::sec::change-in-filing-or-marital-status::b01, ::b02). The engine does not figure each spouse's separate return.";

/* Lines 7, 8, 10a, 10b and 14, or undefined while one waits on the return (or on the filing status answer). */
export function taxInputsOf(
  form: Accessor,
  info: Form3800Info,
): TaxInputs | Unsupported | undefined {
  const separate = separateReturnGap(info.filingStatus);
  if (separate) return separate;
  // 3800-F13: a joint return's carryover from another filing status or spouse.
  if (info.form3800FilingStatusChanged === true) return unsupported(SEPARATE_LIABILITY_GAP);
  const joint = info.filingStatus === "married_filing_jointly";
  const carryovers = (info.form3800Sources?.carryovers ?? []).length > 0;
  if (joint && carryovers && info.form3800FilingStatusChanged === undefined) return undefined;
  const line7 = line7Of(form, info);
  if (typeof line7 !== "number") return line7;
  const line8 = line8Of(form, info);
  const line14 = line14Of(form, info);
  if (line8 === "waiting" || line14 === "waiting") return undefined;
  if (info.foreignTax?.taxesWaiting === true) return undefined;
  const line10a = foreignTaxCredit(form, info);
  return { line7, line8, line10a, line10b: line10bOf(form, info), line14 };
}
