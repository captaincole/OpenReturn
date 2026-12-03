/*
 * The two parts of Form 3800 line 7: Form 1040 line 16 and Schedule 2 line
 * 1z, each as an amount, a wait or a gap. A cross-form read returns a gap as
 * a blank (defineForm.ts), so each part tells a gap from a wait from the rule
 * or the facts that feed it, never adding a gap in as 0.
 */

import type { FormAccessor } from "../../defineForm.js";
import { isUnsupported, type LineAmount } from "../../lineAmount.js";
import { numberOrBlank, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import { line16 } from "../1040/taxAndCredits.js";
import type { Form1040 } from "../1040/types.js";
import type { Form4255FilingInfo } from "../4255/filingInfo.js";
import { form4255ForSchedule2 } from "../4255/schedule2.js";
import { outcomesOf } from "../8936/credit.js";
import type { Form8936FilingInfo } from "../8936/filingInfo.js";
import type { Form8962FilingInfo } from "../8962/filingInfo.js";

type Accessor = { readonly [fieldId: string]: unknown };

export type RegularTaxInfo = Form1040FilingInfo &
  Form4255FilingInfo &
  Form8936FilingInfo &
  Form8962FilingInfo;

const files = (info: RegularTaxInfo, formId: string) => info.mustFile?.[formId]?.value === true;

const FORM_1040 = "form-1040";
const LINE_16_ID = `${FORM_1040}.line.16`;
const LINE_1Z_ID = "schedule-2.0.line.1z_total_lines_1a_through_1y";
const NET_PTC_ID = "form-8962.0.line.26_net_ptc";
const EXCESS_ADVANCE_PTC_ID = "form-8962.0.line.27_excess_advance_ptc";

const PTC_ALLOCATION_GAP =
  "Schedule 2 line 1a is Form 8962 line 29, and Form 8962 line 9 is Yes: Part IV or Part V, which the engine does not model.";

/* A full field id: another form's, as defineForm reads it ("form-" or "schedule-"). */
const isFullFieldId = (key: string) => key.startsWith("form-") || key.startsWith("schedule-");

/* Form 1040's own accessor from a Form 3800 one: a short key reads the Form 1040 field. */
const asForm1040 = (form: Accessor): FormAccessor<Form1040> =>
  new Proxy({} as FormAccessor<Form1040>, {
    get: (_target, key) =>
      typeof key === "string" ? form[isFullFieldId(key) ? key : `${FORM_1040}.${key}`] : undefined,
  });

/*
 * Form 1040 line 16: its field, or, while the field is blank, its own rule
 * (1040/taxAndCredits.ts), which tells a part the engine cannot compute (Form
 * 4972, Form 8978, a section 962 election) from a part that waits.
 */
export function form1040Line16Of(form: Accessor, info: RegularTaxInfo): LineAmount {
  const value = numberOrBlank(form[LINE_16_ID]);
  return value ?? line16(asForm1040(form), info);
}

/* Line 1a, Form 8962 line 29: a gap after a line 9 Yes; waits while lines 26 and 27 are both blank (as Schedule 3 line 15 does). */
function line1aState(form: Accessor, info: RegularTaxInfo): LineAmount | "known" {
  if (!files(info, "form-8962")) return "known";
  if (info.ptcAllocatesPolicyOrMarriageCalc === true) return unsupported(PTC_ALLOCATION_GAP);
  const reconciled =
    numberOrBlank(form[NET_PTC_ID]) !== undefined ||
    numberOrBlank(form[EXCESS_ADVANCE_PTC_ID]) !== undefined;
  return reconciled ? "known" : undefined;
}

/* Lines 1b and 1c, the clean vehicle credit repayments of the Schedules A (Form 8936). */
function lines1bAnd1cState(form: Accessor, info: RegularTaxInfo): LineAmount | "known" {
  if (!files(info, "form-8936")) return "known";
  const outcomes = outcomesOf(form, info);
  if (outcomes === undefined) return undefined;
  return "unsupported" in outcomes ? outcomes : "known";
}

/* Lines 1d, 1e, 1f and 1y, Form 4255's column (q) amounts (4255/schedule2.ts). */
function form4255State(info: RegularTaxInfo): LineAmount | "known" {
  const amounts = form4255ForSchedule2(info);
  if (amounts === undefined) return undefined;
  return amounts !== "none" && "unsupported" in amounts ? amounts : "known";
}

/*
 * Schedule 2 line 1z, "Add lines 1a through 1y": the field, when no line it
 * adds is a gap or waits. The field itself adds a gap as a blank.
 */
export function schedule2Line1zOf(form: Accessor, info: RegularTaxInfo): LineAmount {
  const states = [line1aState(form, info), lines1bAnd1cState(form, info), form4255State(info)];
  const gap = states.find(isUnsupported);
  if (gap !== undefined) return gap;
  if (states.some((state) => state === undefined)) return undefined;
  return sum(form[LINE_1Z_ID]);
}
