/*
 * The California forms a Form 540NR return would need that Form 540NR or
 * Schedule CA (540NR) does not yet carry. Most of the forms listed here file
 * with Form 540 only (decisions.scope.must_file_ca_540) and read Form 540's
 * lines, so on a Form 540NR return they do not file; FTB 3913 files with Form
 * 540NR too, but Schedule CA (540NR) does not yet carry its result (and sets a
 * custom `gap` below). A line of Form 540NR or Schedule CA (540NR) that takes
 * one of them is a named gap when this return would need the form, so the
 * return never prints a silent wrong amount (issue #336, point 4). Which forms:
 * each resolver runs again as if the return were a full-year resident's Form
 * 540, and a form that would file there is listed. A form whose credit and
 * recapture the return can need apart says when its credit lines need it
 * (`needed`): the recapture of FTB 3835 and FTB 3554 is figured on Form 540NR
 * line 73 (otherTaxes.ts), so only a credit makes lines 58 to 63 a gap;
 * Schedule S takes a nonresident's list of states (otherStateCredit.ts).
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { resolve3461Info } from "../3461/resolveInfo.js";
import { resolve3503Info } from "../3503/resolveInfo.js";
import { resolve3506Info } from "../3506/resolveInfo.js";
import { resolve3507Info } from "../3507/resolveInfo.js";
import { resolve3510Info } from "../3510/resolveInfo.js";
import { resolve3514Info } from "../3514/resolveInfo.js";
import { resolve3521Info } from "../3521/resolveInfo.js";
import { resolve3523Info } from "../3523/resolveInfo.js";
import { resolve3526Info } from "../3526/resolveInfo.js";
import { resolve3531Info } from "../3531/resolveInfo.js";
import { resolve3540Info } from "../3540/resolveInfo.js";
import { resolve3541Info } from "../3541/resolveInfo.js";
import { resolve3547Info } from "../3547/resolveInfo.js";
import { resolve3548Info } from "../3548/resolveInfo.js";
import { newEmploymentCreditFactKeys, resolve3554Info } from "../3554/resolveInfo.js";
import { resolve3592Info } from "../3592/resolveInfo.js";
import { resolve3800CaInfo } from "../3800-ca/resolveInfo.js";
import { resolve3801CRInfo } from "../3801-cr/resolveInfo.js";
import { resolve3801Info } from "../3801/resolveInfo.js";
import { resolve3803Info } from "../3803/resolveInfo.js";
import { resolve3804CRInfo } from "../3804-cr/resolveInfo.js";
import { resolve3805pInfo } from "../3805p/resolveInfo.js";
import { resolve3805VInfo } from "../3805v/resolveInfo.js";
import { resolve3805ZInfo } from "../3805z/resolveInfo.js";
import { resolve3807Info } from "../3807/resolveInfo.js";
import { resolve3808Info } from "../3808/resolveInfo.js";
import { resolve3809Info } from "../3809/resolveInfo.js";
import { resolve3814Info } from "../3814/resolveInfo.js";
import { resolve3820Info } from "../3820/resolveInfo.js";
import { resolve3821Info } from "../3821/resolveInfo.js";
import { resolve3831Info } from "../3831/resolveInfo.js";
import { historicRehabCreditFactKeys, resolve3835Info } from "../3835/resolveInfo.js";
import { resolve3853Info } from "../3853/resolveInfo.js";
import { resolve3885AInfo } from "../3885a/resolveInfo.js";
import { resolve3913Info } from "../3913/resolveInfo.js";
import { resolve5805Info } from "../5805/resolveInfo.js";
import { resolve5805FInfo } from "../5805f/resolveInfo.js";
import { resolve5870AInfo } from "../5870a/resolveInfo.js";
import { resolveScheduleD1Info } from "../schedule-d-1/resolveInfo.js";
import { resolveScheduleG1Info } from "../schedule-g-1/resolveInfo.js";
import { resolveScheduleSInfo } from "../schedule-s/resolveInfo.js";
import { scheduleSNeeded } from "./otherStateCredit.js";

/* A California form that Form 540NR lines take, with the name a gap gives it. */
interface FormOnlyWith540 {
  formId: string;
  name: string;
  resolve: (inputs: ResolverInputs) => BaseFilingInfo;
  /*
   * Whether the Form 540NR lines need the form, from this return's answers and
   * the same answers as a full-year resident's; without it, the form is needed
   * when it would file with Form 540.
   */
  needed?: (inputs: ResolverInputs, resident: ResolverInputs) => boolean;
  /* Custom gap text when the form itself files on Form 540NR and only the reading line does not carry it yet. */
  gap?: string;
}

export const FORMS_ONLY_WITH_540: ReadonlyArray<FormOnlyWith540> = [
  { formId: "form-3506", name: "FTB 3506", resolve: resolve3506Info },
  { formId: "form-3510", name: "FTB 3510", resolve: resolve3510Info },
  { formId: "form-3801-cr", name: "FTB 3801-CR", resolve: resolve3801CRInfo },
  { formId: "form-3804-cr", name: "FTB 3804-CR", resolve: resolve3804CRInfo },
  // A nonresident's list of states differs from a resident's (otherStateCredit.ts).
  {
    formId: "schedule-s",
    name: "Schedule S",
    resolve: resolveScheduleSInfo,
    needed: scheduleSNeeded,
  },
  // Schedule P (540NR) Part III takes these two credits too (schedule-p-540nr/partIII.ts).
  { formId: "form-3507", name: "FTB 3507", resolve: resolve3507Info },
  { formId: "form-3541", name: "FTB 3541", resolve: resolve3541Info },
  { formId: "form-3547", name: "FTB 3547", resolve: resolve3547Info },
  // Its credit only: its recapture is figured on Form 540NR line 73 (otherTaxes.ts).
  {
    formId: "form-3554",
    name: "FTB 3554",
    resolve: resolve3554Info,
    needed: (inputs, resident) =>
      newEmploymentCreditFactKeys(inputs).length > 0 &&
      resolve3554Info(resident).mustFile?.["form-3554"]?.value === true,
  },
  { formId: "form-3531", name: "FTB 3531", resolve: resolve3531Info },
  { formId: "form-3814", name: "FTB 3814", resolve: resolve3814Info },
  { formId: "form-3831", name: "FTB 3831", resolve: resolve3831Info },
  { formId: "form-3821", name: "FTB 3821", resolve: resolve3821Info },
  { formId: "form-3820", name: "FTB 3820", resolve: resolve3820Info },
  // The other credits of Form 540 lines 43 to 45 (540/credits.ts), on Form 540NR lines 58 to 60.
  { formId: "form-3503", name: "FTB 3503", resolve: resolve3503Info },
  { formId: "form-3521", name: "FTB 3521", resolve: resolve3521Info },
  { formId: "form-3523", name: "FTB 3523", resolve: resolve3523Info },
  { formId: "form-3548", name: "FTB 3548", resolve: resolve3548Info },
  { formId: "form-3592", name: "FTB 3592", resolve: resolve3592Info },
  { formId: "form-3805z", name: "FTB 3805Z", resolve: resolve3805ZInfo },
  { formId: "form-3807", name: "FTB 3807", resolve: resolve3807Info },
  { formId: "form-3808", name: "FTB 3808", resolve: resolve3808Info },
  { formId: "form-3809", name: "FTB 3809", resolve: resolve3809Info },
  {
    formId: "form-3835",
    name: "FTB 3835",
    resolve: resolve3835Info,
    needed: (inputs) => historicRehabCreditFactKeys(inputs).length > 0,
  },
  // Its credits on lines 58 to 60 and its recapture on line 73.
  { formId: "form-3540", name: "FTB 3540", resolve: resolve3540Info },
  { formId: "form-3800-ca", name: "FTB 3800", resolve: resolve3800CaInfo },
  { formId: "form-3803", name: "FTB 3803", resolve: resolve3803Info },
  { formId: "schedule-g-1", name: "Schedule G-1", resolve: resolveScheduleG1Info },
  { formId: "form-5870a", name: "FTB 5870A", resolve: resolve5870AInfo },
  { formId: "form-3805p", name: "FTB 3805P", resolve: resolve3805pInfo },
  { formId: "form-3514", name: "FTB 3514", resolve: resolve3514Info },
  { formId: "form-3853", name: "FTB 3853", resolve: resolve3853Info },
  { formId: "form-5805", name: "FTB 5805", resolve: resolve5805Info },
  { formId: "form-5805f", name: "FTB 5805F", resolve: resolve5805FInfo },
  { formId: "schedule-d-1", name: "Schedule D-1", resolve: resolveScheduleD1Info },
  { formId: "form-3801", name: "FTB 3801", resolve: resolve3801Info },
  { formId: "form-3885a", name: "FTB 3885A", resolve: resolve3885AInfo },
  { formId: "form-3461", name: "FTB 3461", resolve: resolve3461Info },
  // FTB 3913 files and computes on Form 540NR too; Schedule CA (540NR) does not yet carry its result.
  {
    formId: "form-3913",
    name: "FTB 3913",
    resolve: resolve3913Info,
    gap: "This return needs FTB 3913, which files with Form 540NR, but Schedule CA (540NR) does not yet carry its result.",
  },
  { formId: "form-3805v", name: "FTB 3805V", resolve: resolve3805VInfo },
  { formId: "form-3526", name: "FTB 3526", resolve: resolve3526Info },
];

/* The same answers, as a full-year resident who files Form 540 would give them. */
export function asFullYearResident(inputs: ResolverInputs): ResolverInputs {
  const decisionByKey = new Map(inputs.decisionByKey);
  decisionByKey.set("decisions.scope.must_file_ca_540", true);
  decisionByKey.set("decisions.scope.ca_residency", "full_year");
  return { ...inputs, decisionByKey };
}

/* The ids of the forms in FORMS_ONLY_WITH_540 that this return would file with Form 540. */
export function formsNeededOnly540(inputs: ResolverInputs): string[] {
  const resident = asFullYearResident(inputs);
  return FORMS_ONLY_WITH_540.filter(({ formId, resolve, needed }) =>
    needed === undefined
      ? resolve(resident).mustFile?.[formId]?.value === true
      : needed(inputs, resident),
  ).map(({ formId }) => formId);
}

/* The gap a line gives when it takes a form that this return needs. */
export function formOnly540Gap(formId: string): string {
  const form = FORMS_ONLY_WITH_540.find((entry) => entry.formId === formId);
  if (form?.gap !== undefined) return form.gap;
  const name = form?.name ?? formId;
  return `This return needs ${name}, which the engine figures for Form 540 only, not yet for a Form 540NR return.`;
}
