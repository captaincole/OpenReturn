/*
 * The high-road cannabis credit the return takes: code 246, one line in
 * Schedule P (540) Section A2 ("Offset Tax in Section: A2",
 * ca-540-sched-p-inst-2025::sec::credit-table::b01). FTB 3820 line 10a,
 * Schedule P (540), the Section A2 lines after it, Form 540 lines 43 to 45,
 * Schedule S line 2 and FTB 4197 read it here. `read` takes a full field id.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank, roundDollars, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { Form3507FilingInfo } from "../3507/filingInfo.js";
import type { Form3523FilingInfo } from "../3523/filingInfo.js";
import { filmCreditsAvailable, SECTION_A2_FILM_LINES } from "../3541/creditUsed.js";
import type { Form3541FilingInfo } from "../3541/filingInfo.js";
import type { Form3548FilingInfo } from "../3548/filingInfo.js";
import { newEmploymentCreditOffered } from "../3554/creditUsed.js";
import type { Form3554FilingInfo } from "../3554/filingInfo.js";
import { lambraCreditOffered, type Info as Form3807Info } from "../3807/figures.js";
import { freshFruitA2Count } from "../3814/creditUsed.js";
import { cannabisEquityA2Count } from "../3821/creditUsed.js";
import { homelessHiringA2Count } from "../3831/creditUsed.js";
import type { Form3831FilingInfo } from "../3831/filingInfo.js";
import type { Form3820FilingInfo, HighRoadOwnForm } from "./filingInfo.js";
import {
  BUSINESS_CREDIT_LIMIT,
  claimedByForm,
  HOURLY_LIMITS,
  line1,
  line4,
  line5,
  line6,
  line9,
  statedLine,
  TAX_YEAR,
  worksheetIRow,
} from "./lines.js";

export { HIGH_ROAD_CREDIT_CODE, HIGH_ROAD_CREDIT_NAME } from "./lines.js";

export type ReadField = (fieldId: string) => unknown;
export type Info = Form3820FilingInfo &
  Form3541FilingInfo &
  Form3807Info &
  Form3554FilingInfo &
  Form3831FilingInfo &
  Form3523FilingInfo &
  Form3507FilingInfo &
  Form3548FilingInfo;

const FORM_540_LINE_35 = "form-540.line.35_total_tax_after_credits";
/* Section A2 has four coded lines: lines 6 to 9 (schedule-p/sectionA2.ts). */
const LAST_SECTION_A2_LINE = 9;

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3820 = (info: BaseFilingInfo) => files(info, "form-3820");

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const NONRESIDENT_RETURN = unsupported(
  "FTB 3820 line 10a on a Form 540NR return needs the credit limits of Form 540NR and Schedule P (540NR), which the engine does not figure for this credit.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3820 line 10a is figured only against Form 540; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
const DISREGARDED_SMLLC = unsupported(
  "A credit from a disregarded single member LLC is limited to the regular tax with that LLC's income less the regular tax without it (ca-3820-inst-2025::sec::e-limitations::b02), which needs the tax figured twice; the engine does not figure it.",
);
const sameExpenditureCreditGap = (forms: readonly string[]) =>
  unsupported(
    `${forms.join(", ")} is on the return alongside own-business HRCTC expenditures, and "any deduction or credit otherwise allowed for any qualified expenditure must be reduced by the amount of HRCTC credit allowed" (ca-3820-inst-2025::sec::e-limitations::b01; R&TC 17053.64(h)); no fact says which expenditures both credits count, so the engine does not figure the reduction.`,
  );
const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is over $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3820-inst-2025::sec::general-information::b02, ::line-10c-credit-amount-to-be-elected-as-refundable-in-future-years::b01) can apply; the engine does not figure the limit across every business credit.",
);
const NO_SCHEDULE_P = unsupported(
  "The credit cannot reduce regular tax below tentative minimum tax (ca-3820-inst-2025::sec::e-limitations::b03), which Schedule P (540) Section A2 figures; the decision says Schedule P (540) does not file, though a Section A2 credit attaches it (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01).",
);
const NO_SECTION_A2_LINE = unsupported(
  "Schedule P (540) Section A2 lines 6 to 9 already hold the credits that come before code 246, so code 246 needs a continuation statement, which the engine does not write.",
);
const PERIOD_OUTSIDE_TAX_YEAR = unsupported(
  "A Worksheet I period is not inside calendar year 2025; the engine figures a calendar-year 2025 return, and a period that spans two years has two minimum wages (ca-3820-inst-2025::sec::instructions-for-worksheet-i-qualified-employment-compensation-expenditures::b03).",
);

/* Lines 1 to 9 of one form. A K-1 form has no lines 1 to 6; the own form no line 7. */
export interface HighRoadFormLines {
  kind: "own" | "pass_through";
  line1?: number;
  line2?: number;
  line3?: number;
  line4?: number;
  line5?: number;
  line6?: number;
  line7?: number;
  line8: number;
  line9: number;
}

const NOT_QUALIFIED = { line1: 0, line2: 0, line3: 0, line4: 0, line5: 0, line6: 0 };

/* Worksheet I line 1 with its cents; undefined while a row waits. */
export function worksheetQualified(own: HighRoadOwnForm): number[] | Unsupported | undefined {
  const qualified: number[] = [];
  for (const row of own.rows) {
    if (row.periodYear === undefined || row.input === undefined) return undefined;
    if (row.periodYear !== TAX_YEAR || HOURLY_LIMITS[row.periodYear] === undefined) {
      return PERIOD_OUTSIDE_TAX_YEAR;
    }
    qualified.push(worksheetIRow(row.input, row.periodYear).qualified);
  }
  return qualified;
}

/*
 * Lines 1 to 6 of the own form: 0 when the business does not qualify (no TCR,
 * no health/retirement benefits, or no qualifying full-time employment
 * compensation under R&TC 17053.64(b)(4)(A)) or only a carryover files it.
 */
function ownCreditLines(own: HighRoadOwnForm) {
  if (own.factKey === undefined || own.qualified === false) return NOT_QUALIFIED;
  if (own.qualified === undefined || own.safety === undefined || own.workforce === undefined) {
    return undefined;
  }
  const qualified = worksheetQualified(own);
  if (qualified === undefined || isGap(qualified)) return qualified;
  const employment = line1(qualified);
  if (employment <= 0) return NOT_QUALIFIED;
  const line2 = statedLine(own.safety);
  const line3 = statedLine(own.workforce);
  const total = line4(employment, line2, line3);
  const fifth = line5(total);
  return { line1: employment, line2, line3, line4: total, line5: fifth, line6: line6(fifth) };
}

/* Every form's lines 1 to 9, the own form first; undefined while an amount waits. */
export function highRoadFormLines(
  info: BaseFilingInfo,
): HighRoadFormLines[] | Unsupported | undefined {
  const form = info as Form3820FilingInfo;
  const lines: HighRoadFormLines[] = [];
  if (form.highRoadOwn !== undefined) {
    const credit = ownCreditLines(form.highRoadOwn);
    if (credit === undefined || isGap(credit)) return credit;
    const carryover = form.highRoadOwn.carryover;
    if (carryover === undefined) return undefined;
    const line8 = roundDollars(carryover);
    lines.push({ kind: "own", ...credit, line8, line9: line9(credit.line6, 0, line8) });
  }
  for (const k1 of form.highRoadPassThrough ?? []) {
    if (k1.credit === undefined || k1.carryover === undefined) return undefined;
    const line7 = roundDollars(k1.credit);
    const line8 = roundDollars(k1.carryover);
    lines.push({ kind: "pass_through", line7, line8, line9: line9(0, line7, line8) });
  }
  return lines;
}

/* Current-year own credits that can overlap own HRCTC wages or safety expenditures (R&TC 17053.64(h)). */
function overlappingCreditForms(info: Info): string[] {
  const own = info.highRoadOwn;
  if (own === undefined || own.qualified === false) return [];
  const hasOwnWages = own.rows.length > 0;
  const hasOwnSafety = (own.safety ?? 0) > 0;
  const overlaps: string[] = [];
  if (hasOwnWages && files(info, "form-3554") && info.form3554?.businessStated === true) {
    overlaps.push("FTB 3554 (New Employment Credit)");
  }
  if (hasOwnWages && files(info, "form-3831") && info.form3831?.businessStated === true) {
    overlaps.push("FTB 3831 (Homeless Hiring Tax Credit)");
  }
  if (hasOwnWages && files(info, "form-3523") && info.caResearch?.own !== undefined) {
    overlaps.push("FTB 3523 (Research Credit)");
  }
  if (hasOwnWages && files(info, "form-3507") && (info.prisonLaborWages ?? 0) > 0) {
    overlaps.push("FTB 3507 (Prison Inmate Labor Credit)");
  }
  if (hasOwnSafety && files(info, "form-3548") && info.form3548?.hasOwnExpenditures === true) {
    overlaps.push("FTB 3548 (Disabled Access Credit)");
  }
  return overlaps;
}

/* A case of the whole return the engine does not handle, else undefined. */
export function highRoadReturnGap(info: Info): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  if (info.highRoadOwn?.throughSmllc === true) return DISREGARDED_SMLLC;
  const overlaps = overlappingCreditForms(info);
  if (overlaps.length > 0) return sameExpenditureCreditGap(overlaps);
  return undefined;
}

/*
 * Schedule P (540) Section A2 column (a) for code 246: line 9 of every form
 * added. 0 with no FTB 3820 or nothing available. Above $5,000,000 of tax the
 * business credit limit can bind, and the engine does not figure it.
 */
export function highRoadCreditOffered(
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined {
  if (!files3820(info)) return 0;
  const forms = highRoadFormLines(info);
  if (forms === undefined || isGap(forms)) return forms;
  const available = sum(...forms.map((form) => form.line9));
  if (available <= 0) return 0;
  const gap = highRoadReturnGap(info as Info);
  if (gap !== undefined) return gap;
  const tax = numberOrBlank(read(FORM_540_LINE_35));
  if (tax === undefined) return undefined;
  if (tax > BUSINESS_CREDIT_LIMIT) return OVER_BUSINESS_CREDIT_LIMIT;
  return available;
}

/* 1 when the return offers this credit in Section A2, for the lines after it; a gap or a wait passes through. */
export function highRoadA2Count(read: ReadField, info: BaseFilingInfo) {
  const offered = highRoadCreditOffered(read, info);
  if (typeof offered !== "number") return offered;
  return offered > 0 ? 1 : 0;
}

/*
 * DECISION (2026-11-28, by the author, 3820-2): in Schedule P (540) Section
 * A2 the high-road cannabis credit (246) takes the line after FTB 3541's
 * original and new motion picture credits, FTB 3807's LAMBRA credit, FTB
 * 3831's Homeless Hiring Tax Credit (244), FTB 3554's New Employment Credit
 * (234), FTB 3814's new donated fresh fruits
 * or vegetables credit (238) and FTB 3821's cannabis equity tax credit (247),
 * and before FTB 3808's MEA credit (211), FTB 3548's disabled access credit
 * (205) and FTB 3547's transportation credit (204).
 * - Section A2: "complete column (a) through column (d) for each credit in
 *   each section before going to the next section"
 *   (ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01): no order
 *   inside the section.
 * - Section B2's rule for an order: "Generally, it is to your advantage to
 *   apply credits with limited carryovers before credits with no limitation
 *   on carryover" (::section-b2-instructions::b01). This credit carries over
 *   "for eight taxable years" (ca-3820-inst-2025::sec::g-carryover::b01);
 *   code 244 for three years (3831-1), code 234 for five and code 238 for
 *   seven (decisions A171, A172),
 *   code 247 for eight (3821-1), code 211 for ten (3808-1); codes 205 and 204
 *   "until exhausted".
 * The engine applies the rule of decisions A171 and A172: the limited
 * carryover goes before the two unlimited ones, and after the film and LAMBRA
 * credits; among the credits placed after those, the shorter carryover goes
 * first, so 8 years follows 3, 5 and 7 and comes before 10. The tie of eight
 * years with code 247 keeps the Credit Table's printed order, 247 before 246
 * (ca-540-sched-p-inst-2025::sec::credit-table::b01). One order for every return. It changes
 * dollars only when the tax over TMT cannot cover every Section A2 credit.
 */
export function highRoadScheduleLine(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const film = filmCreditsAvailable(info);
  if (film === undefined || isGap(film)) return film;
  const lambra = lambraCreditOffered(read, info);
  if (lambra === undefined || isGap(lambra)) return lambra;
  const newEmployment = newEmploymentCreditOffered(read, info);
  if (newEmployment === undefined || isGap(newEmployment)) return newEmployment;
  const freshFruit = freshFruitA2Count(read, info);
  if (typeof freshFruit !== "number") return freshFruit;
  // FTB 3831's credit (244, three years) before it: the shorter carryover first.
  const homelessHiring = homelessHiringA2Count(read, info);
  if (typeof homelessHiring !== "number") return homelessHiring;
  // FTB 3821's credit (247, eight years too) before it: the Credit Table prints 247 first.
  const cannabisEquity = cannabisEquityA2Count(read, info);
  if (typeof cannabisEquity !== "number") return cannabisEquity;
  const filmA2 = film.filter((credit) => credit.program.section === "A2").length;
  const before = sum(
    filmA2,
    lambra > 0 ? 1 : 0,
    homelessHiring,
    newEmployment > 0 ? 1 : 0,
    freshFruit,
    cannabisEquity,
  );
  const line = SECTION_A2_FILM_LINES[0] + before;
  return line > LAST_SECTION_A2_LINE ? NO_SECTION_A2_LINE : line;
}

/*
 * The credit the return takes: Schedule P (540) column (b) of the code 246
 * line (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01); "This
 * amount may be less than the amount on line 9 if your credit is limited by
 * your tax liability" (ca-3820-inst-2025::sec::line-10a-credit-claimed::b01).
 * 0 with no FTB 3820 or no credit offered. A gap passes through, so Form 540
 * never drops the credit in silence. Undefined while it waits.
 */
export function highRoadCreditUsed(read: ReadField, info: Info): number | Unsupported | undefined {
  const offered = highRoadCreditOffered(read, info);
  if (typeof offered !== "number") return offered;
  if (offered <= 0) return 0;
  if (!files(info, "schedule-p")) return NO_SCHEDULE_P;
  const line = highRoadScheduleLine(read, info);
  if (typeof line !== "number") return line;
  return numberOrBlank(read(`schedule-p.2.part3.${line}_credit_used_col_b`));
}

/* The same for a reader typed with only the base filing info (Form 540, Schedule S). */
export const highRoadCreditOnReturn = (
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined => highRoadCreditUsed(read, info as Info);

/* Line 10a of each form: the return's credit, own form first (lines.ts, claimedByForm). */
export function highRoadClaimedByForm(
  read: ReadField,
  info: BaseFilingInfo,
): number[] | Unsupported | undefined {
  const forms = highRoadFormLines(info);
  if (forms === undefined || isGap(forms)) return forms;
  const used = highRoadCreditOnReturn(read, info);
  if (typeof used !== "number") return used;
  return claimedByForm(
    forms.map((form) => form.line9),
    used,
  );
}
