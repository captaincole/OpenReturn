/*
 * FTB 3821's lines 1 to 4 of each form, and the credit the return takes: code
 * 247, one line in Schedule P (540) Section A2 ("Offset Tax in Section: A2",
 * ca-540-sched-p-inst-2025::sec::credit-table::b01) for the sum of every form.
 * The form's bindings, Schedule P (540), FTB 3820's, FTB 3808's, FTB 3548's,
 * FTB 3547's and FTB 3540's Section A2 lines, Form 540 lines 43 to 45, Schedule S line 2 and FTB 4197
 * read it here. `read` takes a full field id.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { atLeast, numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { filmCreditsAvailable, SECTION_A2_FILM_LINES } from "../3541/creditUsed.js";
import type { Form3541FilingInfo } from "../3541/filingInfo.js";
import { newEmploymentCreditOffered } from "../3554/creditUsed.js";
import type { Form3554FilingInfo } from "../3554/filingInfo.js";
import { lambraCreditOffered, type Info as Form3807Info } from "../3807/figures.js";
import { freshFruitA2Count } from "../3814/creditUsed.js";
import { homelessHiringA2Count } from "../3831/creditUsed.js";
import type { CannabisEquityForm, Form3821FilingInfo } from "./filingInfo.js";
import { claimedByForm, formLines, type FormLines } from "./lines.js";

export type ReadField = (fieldId: string) => unknown;
export type Info = Form3821FilingInfo & Form3541FilingInfo & Form3807Info & Form3554FilingInfo;

/* Section A2 has four coded lines: lines 6 to 9 (schedule-p/sectionA2.ts). */
const LAST_SECTION_A2_LINE = 9;

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3821 = (info: BaseFilingInfo) => files(info, "form-3821");

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const NONRESIDENT_RETURN = unsupported(
  "FTB 3821 line 5a on a Form 540NR return needs the credit limits of Form 540NR and Schedule P (540NR), which the engine does not figure for this credit.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3821 line 5a is figured only against Form 540; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
const DISREGARDED_SMLLC = unsupported(
  "The credit of a license held by a disregarded single member LLC is limited to the regular tax with that LLC's income less the regular tax without it (ca-3821-inst-2025::sec::c-limitations::b02); the engine does not figure the tax twice.",
);
const NO_SCHEDULE_P = unsupported(
  "The credit cannot reduce regular tax below tentative minimum tax (ca-3821-inst-2025::sec::c-limitations::b03), which Schedule P (540) Section A2 figures; the decision says Schedule P (540) does not file, though a Section A2 credit attaches it (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01).",
);
const NO_SECTION_A2_LINE = unsupported(
  "Schedule P (540) Section A2 lines 6 to 9 already hold the credits that come before it (FTB 3541's original and new credits, FTB 3807's LAMBRA credit, FTB 3831's Homeless Hiring Tax Credit, FTB 3554's New Employment Credit and FTB 3814's credit), so code 247 needs a continuation statement, which the engine does not write.",
);

/* Lines 1 to 4 of one form; undefined while its credit, carryover or approval waits. */
export function linesOfForm(form: CannabisEquityForm): FormLines | undefined {
  if (form.carryover === undefined || form.approvalPending === true) return undefined;
  if (form.kind === "pass_through" && form.passThroughCredit === undefined) return undefined;
  return formLines({
    qualified: form.qualified,
    passThroughCredit: form.kind === "pass_through" ? form.passThroughCredit : undefined,
    carryover: form.carryover,
  });
}

/* Lines 1 to 4 of every form, in print order; undefined while one waits. */
export function linesOfEveryForm(info: Form3821FilingInfo): FormLines[] | undefined {
  const lines = (info.cannabisEquityForms ?? []).map(linesOfForm);
  return lines.every((each) => each !== undefined) ? (lines as FormLines[]) : undefined;
}

/* A case of the whole return the engine does not handle, else undefined. */
export function cannabisEquityReturnGap(info: Form3821FilingInfo): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  if (info.cannabisEquityThroughSmllc === true) return DISREGARDED_SMLLC;
  return undefined;
}

/*
 * Schedule P (540) Section A2 column (a) for code 247: the line 4 of every
 * form added ("enter the sum of credit claimed from all forms FTB 3821 on your
 * tax return", ca-3821-inst-2025::sec::specific-line-instructions::b01). 0
 * with no FTB 3821 or nothing available. Schedule P (540) enforces the
 * $5,000,000 business credit limitation across Part III (businessCreditLimit.ts).
 */
export function cannabisEquityCreditOffered(
  _read: ReadField,
  info: Form3821FilingInfo,
): number | Unsupported | undefined {
  if (!files3821(info)) return 0;
  const lines = linesOfEveryForm(info);
  if (lines === undefined) return undefined;
  const available = sum(...lines.map((each) => each.line4));
  if (available <= 0) return 0;
  const gap = cannabisEquityReturnGap(info);
  if (gap !== undefined) return gap;
  return available;
}

/* 1 when the return offers this credit in Section A2, for the lines after it; a gap or a wait passes through. */
export function cannabisEquityA2Count(read: ReadField, info: BaseFilingInfo) {
  const offered = cannabisEquityCreditOffered(read, info as Form3821FilingInfo);
  if (typeof offered !== "number") return offered;
  return offered > 0 ? 1 : 0;
}

/*
 * DECISION (2026-11-28, by the author, 3821-1): in Schedule P (540) Section
 * A2 the cannabis equity tax credit (247) takes the line after FTB 3541's
 * original and new motion picture credits, FTB 3807's LAMBRA credit, FTB
 * 3831's Homeless Hiring Tax Credit (244), FTB 3554's New Employment Credit
 * (234) and FTB 3814's new donated fresh fruits
 * or vegetables credit (238), and before FTB 3820's high-road cannabis credit
 * (246), FTB 3808's MEA credit (211), FTB 3548's disabled access credit
 * (205), FTB 3547's donated agricultural products transportation credit (204)
 * and FTB 3540's credits.
 * - Schedule P (540) Section A2: "complete column (a) through column (d) for
 *   each credit in each section before going to the next section"
 *   (ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01): no order
 *   inside the section.
 * - Section B2's rule for an order: "Generally, it is to your advantage to
 *   apply credits with limited carryovers before credits with no limitation on
 *   carryover" (::section-b2-instructions::b01). This credit carries over "for
 *   eight taxable years" (ca-3821-inst-2025::sec::e-carryover::b01), a limited
 *   carryover; code 244 for three years (3831-1), code 234 for five years and
 *   code 238 for seven (decisions A171,
 *   A172); codes 205 and 204 "until exhausted".
 * The engine applies that rule in Section A2, as decisions A148, A150, A171
 * and A172 do: the limited carryover goes before the unlimited ones, and among
 * the credits placed after the film and LAMBRA credits the shorter carryover
 * goes first (3, 5, 7, then 8 years, and code 211's 10 after). Code 246 also
 * carries over eight years (3820-2); the tie keeps the Credit Table's printed
 * order, 247 before 246 (::credit-table::b01). One order for every return. It changes
 * dollars only when the tax over TMT cannot cover every Section A2 credit.
 */
export function cannabisEquityScheduleLine(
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
  const filmA2 = film.filter((credit) => credit.program.section === "A2").length;
  const before = sum(
    filmA2,
    lambra > 0 ? 1 : 0,
    homelessHiring,
    newEmployment > 0 ? 1 : 0,
    freshFruit,
  );
  const line = SECTION_A2_FILM_LINES[0] + before;
  return line > LAST_SECTION_A2_LINE ? NO_SECTION_A2_LINE : line;
}

function scheduleLineWithOffered(
  read: ReadField,
  info: Info,
): { offered: number; line: number } | Unsupported | undefined {
  const offered = cannabisEquityCreditOffered(read, info);
  if (typeof offered !== "number") return offered;
  if (offered <= 0) return { offered: 0, line: 0 };
  if (!files(info, "schedule-p")) return NO_SCHEDULE_P;
  const line = cannabisEquityScheduleLine(read, info);
  if (typeof line !== "number") return line;
  return { offered, line };
}

/*
 * The credit used: Schedule P (540) column (b) of the code 247 line
 * (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01); "This amount
 * may be less than the amount on line 4 if your credit is limited by your tax
 * liability" (ca-3821-inst-2025::sec::line-5a-credit-claimed::b01). 0 with no
 * FTB 3821 or no credit offered. A gap passes through, so Form 540 never drops
 * the credit in silence. Undefined while it waits.
 */
export function cannabisEquityCreditUsed(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const row = scheduleLineWithOffered(read, info);
  if (row === undefined || isGap(row)) return row;
  if (row.offered <= 0) return 0;
  return numberOrBlank(read(`schedule-p.2.part3.${row.line}_credit_used_col_b`));
}

/*
 * Code 247 disallowed by the $5,000,000 business credit limitation across all
 * FTB 3821 copies: the unused part (column (a) less column (b)) up to the
 * remaining tax balance in column (c) (schedule-p/businessCreditLimit.ts).
 * When tax limits the credit, column (c) is 0; when the $5M cap limits it,
 * column (c) still holds tax that could not be offset.
 */
export function cannabisEquityDisallowedByLimit(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const row = scheduleLineWithOffered(read, info);
  if (row === undefined || isGap(row)) return row;
  if (row.offered <= 0) return 0;
  const colB = numberOrBlank(read(`schedule-p.2.part3.${row.line}_credit_used_col_b`));
  const colC = numberOrBlank(read(`schedule-p.2.part3.${row.line}_tax_balance_col_c`));
  if (colB === undefined || colC === undefined) return undefined;
  return atLeast(0, Math.min(row.offered - colB, colC));
}

/* The same for a reader typed with only the base filing info (Form 540, Schedule S, FTB 4197). */
export const cannabisEquityCreditOnReturn = (
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined => cannabisEquityCreditUsed(read, info as Info);

/* Line 5a of the form at `index`: its share of the credit used, the forms in print order. */
export function cannabisEquityClaimedOnForm(
  read: ReadField,
  info: BaseFilingInfo,
  index: number,
): number | Unsupported | undefined {
  const lines = linesOfEveryForm(info as Info);
  if (lines === undefined) return undefined;
  const line4s = lines.map((each) => each.line4);
  if (sum(...line4s) <= 0) return lines[index] === undefined ? undefined : 0;
  const used = cannabisEquityCreditOnReturn(read, info);
  if (typeof used !== "number") return used;
  return claimedByForm(used, line4s)[index];
}

/*
 * FTB 4197's CBIS row, column (d): the credit claimed on the own form (its
 * line 5a). 0 with no own form. Undefined while it waits.
 */
export function cannabisEquityClaimedOwn(
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined {
  const forms = (info as Info).cannabisEquityForms ?? [];
  const own = forms.findIndex((form) => form.kind === "own");
  return own < 0 ? 0 : cannabisEquityClaimedOnForm(read, info, own);
}
