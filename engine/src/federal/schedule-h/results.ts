/*
 * What other forms read from Schedule H: the household employment taxes on
 * Schedule 2 line 9. "IF you file Form 1040 ... THEN enter the amount from
 * Schedule H, line 8 or, if applicable, line 26, on Schedule 2 (Form 1040), line 9"
 * (irs-1040sh-inst-2025::sec::line-27::b01). Line 8 when line 9 is No (form face:
 * "No. Stop. Include the amount from line 8 above on Schedule 2"); line 26 when
 * the schedule reaches Part III (line 27 Yes).
 */

import { numberOrBlank } from "../../money.js";

type ReturnFields = { readonly [fieldId: string]: unknown };

const LINE_8 = "schedule-h.0.line.8";
const LINE_9_NO = "schedule-h.0.line.9_no";
const LINE_26 = "schedule-h.1.line.26";
const LINE_27_YES = "schedule-h.1.line.27_yes";

/* Schedule 2 line 9: blank when Schedule H does not file, or while its total waits. */
export function householdEmploymentTaxes(form: ReturnFields): number | undefined {
  if (form[LINE_27_YES] === true) return numberOrBlank(form[LINE_26]);
  if (form[LINE_9_NO] === true) return numberOrBlank(form[LINE_8]);
  return undefined;
}

/*
 * True while Schedule H reaches Part III and line 26 is still blank: a total
 * that adds Schedule 2 line 9 would count it as 0, so it waits too.
 */
export function householdEmploymentTaxesWait(form: ReturnFields): boolean {
  return form[LINE_27_YES] === true && numberOrBlank(form[LINE_26]) === undefined;
}
