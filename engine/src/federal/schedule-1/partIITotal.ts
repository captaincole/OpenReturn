/*
 * Line 26: "Add lines 11 through 23 and 25" (irs-1040s1-face-2025). Each line
 * is a part that says what it adds: its amount, 0 when nothing applies, or
 * blank while it waits for an answer. A line that waits is blank on the form,
 * and a blank reads as nothing, so each part names when its line waits; the
 * total is blank while one does (sumWhenAllKnown). A gap on a line reaches
 * line 26 by the engine's rule (gapsOnRead.ts).
 */

import type { FormAccessor } from "../../defineForm.js";
import { sumWhenAllKnown, type LineAmount } from "../../lineAmount.js";
import { sum } from "../../money.js";
import { iraAbsorbedPriorExcess } from "../5329/receivers.js";
import type { Form8853FilingInfo } from "../8853/filingInfo.js";
import { files8853 } from "../8853/results.js";
import { line11Waits } from "./educatorExpenses.js";
import { line12Waits } from "./employeeBusinessExpenses.js";
import type { Schedule1FilingInfo } from "./filingInfo.js";
import type { Schedule1 } from "./types.js";

type Form = FormAccessor<Schedule1>;
type Info = Schedule1FilingInfo;

/* A line's amount; blank while it waits, else 0 when blank. */
function partOf(value: unknown, waits: boolean): LineAmount {
  if (typeof value === "number") return value;
  return waits ? undefined : 0;
}

/* Line 14 waits while a Form 3903 has no line 5 yet (movingExpenses.ts). */
const line14Waits = (info: Info) =>
  info.mustFile?.["form-3903"]?.value === true &&
  info.armedForcesStorageFees === undefined &&
  info.movingTotalsGap === undefined &&
  info.movingExpenseDeduction === undefined;

/* Line 15 waits while Schedule SE files and its line 13 is blank. */
const line15Waits = (info: Info) => info.mustFile?.["schedule-se"]?.value === true;

/* Line 17 waits while a Form 7206 plan waits (federal/7206/results.ts). */
const line17Waits = (info: Info) => (info.form7206Plans ?? []).length > 0;

/* Line 19a waits for the agreement's answers (answers.ts). */
const line19aWaits = (info: Info) =>
  info.alimonyPaid !== undefined && info.alimonyPaidDeductible === undefined;

/* Line 20 waits while a contribution's worksheet waits (answerBindings.ts). */
const line20Waits = (form: Form, info: Info) =>
  sum(info.iraContributions, iraAbsorbedPriorExcess(form)) > 0;

/* Line 21 waits for the dependent answer or Form 1040 line 9 (studentLoanInterest.ts). */
const line21Waits = (info: Info) =>
  info.studentLoanInterestPaid !== undefined &&
  info.filingStatus !== "married_filing_separately" &&
  info.studentLoanClaimedAsDependent !== true;

/* Line 23 waits while Form 8853 line 5 waits (federal/8853/results.ts form8853Total). */
const line23Waits = (info: Info & Form8853FilingInfo) => {
  const field = "0.line.5_archer_msa_deduction";
  const expected = (info.form8853Expected ?? []).includes(field);
  return files8853(info) && expected && info.form8853Lines?.[field] === undefined;
};

/*
 * Form 8815 line 9 reads lines 12 through 20, 23 and 25 (not line 26, which
 * holds line 11 after Form 8815's exclusion, nor line 21): true while one of
 * them waits, other than line 20, which line 9 waits for itself. `read` takes
 * a full field id. Only on a return that files Schedule 1. Line 12 waits here
 * only for Form 2106's totals: its performing artist's AGI test reads Form
 * 1040 line 9, which Form 8815 changes.
 */
export function partIIWaitsForForm8815(read: (fieldId: string) => unknown, info: Info): boolean {
  const blank = (line: string) => typeof read(`schedule-1.1.line.${line}`) !== "number";
  const form2106Waits =
    info.mustFile?.["form-2106"]?.value === true &&
    !info.form2106TotalsGap &&
    info.form2106Totals === undefined;
  return (
    (blank("12") && form2106Waits) ||
    blank("13") ||
    (blank("14") && line14Waits(info)) ||
    (blank("15") && line15Waits(info)) ||
    (blank("17") && line17Waits(info)) ||
    (blank("19a") && line19aWaits(info)) ||
    (blank("23") && line23Waits(info)) ||
    blank("25")
  );
}

/*
 * The parts of line 26, in form order. Lines 13 and 25 are an amount whenever
 * they do not wait (0 with no Form 8889; line 25 a sum), so their blank waits.
 */
export function line26(form: Form, info: Info): LineAmount {
  const educator = partOf(form["1.line.11"], line11Waits(form, info));
  const businessExpenses = partOf(form["1.line.12"], line12Waits(form, info));
  const hsa = partOf(form["1.line.13"], true);
  const moving = partOf(form["1.line.14"], line14Waits(info));
  const selfEmploymentTax = partOf(form["1.line.15"], line15Waits(info));
  const selfEmployedPlans = partOf(form["1.line.16"], false);
  const healthInsurance = partOf(form["1.line.17"], line17Waits(info));
  const savingsPenalty = partOf(form["1.line.18"], false);
  const alimony = partOf(form["1.line.19a"], line19aWaits(info));
  const ira = partOf(form["1.line.20"], line20Waits(form, info));
  const studentLoan = partOf(form["1.line.21"], line21Waits(info));
  const archerMsa = partOf(form["1.line.23"], line23Waits(info));
  const otherAdjustments = partOf(form["1.line.25"], true);
  return sumWhenAllKnown(
    educator,
    businessExpenses,
    hsa,
    moving,
    selfEmploymentTax,
    selfEmployedPlans,
    healthInsurance,
    savingsPenalty,
    alimony,
    ira,
    studentLoan,
    archerMsa,
    otherAdjustments,
  );
}
