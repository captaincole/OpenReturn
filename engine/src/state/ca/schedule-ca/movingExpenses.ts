/*
 * Schedule CA (540) lines that take FTB 3913 results, for a non-military move:
 * line 14 column C (line 5 on Yes) and line 1h column C (line 4 − line 3 on No)
 * (ca-540-sched-ca-inst-2025::sec::line-11-through-line-25::b02;
 * ca-3913-inst-2025::sec::line-5::b01). A military move has "no California
 * adjustment". Line 26 column C adds the Section C column C lines.
 *
 * With no FTB 3913, each line keeps its earlier reason: the other items of line
 * 1h column C and of line 26 column C have no facts yet.
 */

import type { FormAccessor, FormSpec } from "../../../defineForm.js";
import { employerExcessInFederalIncome } from "../../../federal/8889/otherIncome.js";
import { atLeast, numberOrBlank, roundDollars, sumOrBlank } from "../../../money.js";
import { assumedNone, unsupported } from "../../../types.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import { statedAddition, statedSubtraction } from "./statedAdjustments.js";
import type { ScheduleCa } from "./types.js";

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];

const LINE_1H_ADDITIONS_GAP =
  "Line 1h column C: no other earned income that California taxes is on the return (no employer HSA contribution in W-2 box 12 code W, no FTB 3913 excess reimbursement, no stated amount).";
const LINE_14_ADDITIONS_GAP =
  "CA moving expense addition (for non-military taxpayers who can deduct under CA but not federal) requires FTB 3913 data — no FTB 3913 ingestion path exists yet.";
const LINE_26_ADDITIONS_GAP =
  "Line 26 col C — aggregates 11-23+25 col C; all upstream rows are unsupported.";

/* Line 1h: "Identify the type of other earned income" (ca-540-sched-ca-inst-2025::sec::h-other-earned-income::b01). */
const MOVING_EXCESS_TYPE = "FTB 3913 excess reimbursement";
const EMPLOYER_HSA_TYPE = "Employer HSA contribution";

/*
 * California does not conform to HSAs: "Enter the amount of any employer HSA
 * contribution from federal Form W-2 ... box 12, code W on line 1h, column C"
 * (ca-540-sched-ca-inst-2025::sec::h-other-earned-income::b02). Rounded; blank with none.
 * Less the excess employer contributions that federal income already holds
 * (W-2 box 1 or Schedule 1 line 8z, 8889/otherIncome.ts): column A has them.
 */
function employerHsa(info: ScheduleCaFilingInfo): number | undefined {
  const amount = info.hsaEmployerContributions;
  if (amount === undefined || amount <= 0) return undefined;
  const notFederal = atLeast(0, roundDollars(amount) - employerExcessInFederalIncome(info));
  return notFederal > 0 ? notFederal : undefined;
}

/* Line 26 column C: "Add line 11 through line 23 and line 25" (line-11-through-line-25::b08). */
const SECTION_C_ADDITIONS = [
  "2.line.c12_additions",
  "2.line.c14_additions",
  "2.line.c19a_additions",
  "2.line.c20_additions",
  "2.line.c21_additions",
  "3.line.c25_additions",
] as const;

const files3913 = (info: ScheduleCaFilingInfo) => info.mustFile?.["form-3913"]?.value === true;

/* An FTB 3913 amount: unsupported with a gap, blank while a move waits for an answer. */
function fromForm3913(info: ScheduleCaFilingInfo, amount: number | undefined) {
  if (info.caMovingTotalsGap) return unsupported(info.caMovingTotalsGap);
  return info.caMovingWaits ? undefined : amount;
}

/* A stated line 1h amount in column B or C (partIStated.ts). */
const stated1h = (info: ScheduleCaFilingInfo) =>
  statedSubtraction(info, "1h") !== undefined || statedAddition(info, "1h") !== undefined;

/*
 * Line 1h type: the federal type, then the FTB 3913 excess when there is one.
 * MANUAL EDIT: then the stated item's type, with a stated amount.
 */
function line1hIncomeType(form: FormAccessor<ScheduleCa>, info: ScheduleCaFilingInfo) {
  const federal = form["form-1040.line.1h_type"];
  const types = [
    typeof federal === "string" ? federal : undefined,
    employerHsa(info) === undefined ? undefined : EMPLOYER_HSA_TYPE,
    files3913(info) && info.caMovingReimbursementExcess !== undefined
      ? MOVING_EXCESS_TYPE
      : undefined,
    stated1h(info) ? info.caLine1hDescription : undefined,
  ].filter((type) => type !== undefined);
  return types.length === 0 ? undefined : types.join(", ");
}

/*
 * Line 1h column C: the employer HSA contribution, the excess reimbursement of
 * a non-military FTB 3913, and the other earned income California taxes as
 * stated (statedAdjustments.ts). With none, the line keeps its reason.
 */
function line1hColumnC(info: ScheduleCaFilingInfo) {
  const known = sumOrBlank(employerHsa(info), statedAddition(info, "1h"));
  // No input says this applies: a reader counts the gap as nothing (gapsOnRead.ts).
  if (!files3913(info)) return known ?? assumedNone(LINE_1H_ADDITIONS_GAP);
  const excess = fromForm3913(info, info.caMovingReimbursementExcess);
  if (typeof excess === "object" || info.caMovingWaits) return excess;
  if (excess === undefined && known === undefined) return assumedNone(LINE_1H_ADDITIONS_GAP);
  return sumOrBlank(excess, known);
}

export const movingExpenseBindings: Bindings = {
  "0.line.1h_income_type": line1hIncomeType,
  "0.line.1h_additions": (_, info) => line1hColumnC(info),
  // Line 14 column C holds only the FTB 3913 deduction: blank for a military move.
  "2.line.c14_additions": (_, info) =>
    files3913(info)
      ? fromForm3913(info, info.caMovingExpenseDeduction)
      : // No input says this applies: a reader counts the gap as nothing (gapsOnRead.ts)
        assumedNone(LINE_14_ADDITIONS_GAP),
  /*
   * Line 26 column C with an FTB 3913: the column C lines the engine figures
   * (line 14, line 21); the others have no facts and read as blank, as in column B.
   */
  // MANUAL EDIT: also with an amount on another column C line (alimony.ts, partIStated.ts).
  "3.line.c26_additions": (form, info) =>
    files3913(info) || SECTION_C_ADDITIONS.some((id) => numberOrBlank(form[id]) !== undefined)
      ? sumOrBlank(...SECTION_C_ADDITIONS.map((id) => form[id]))
      : // No input says this applies: a reader counts the gap as nothing (gapsOnRead.ts)
        assumedNone(LINE_26_ADDITIONS_GAP),
};
