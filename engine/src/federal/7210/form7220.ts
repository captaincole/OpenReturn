/*
 * The Form 7220 a Form 7210 facility needs. "If you are claiming the increased
 * credit amount on Part IV, line 10, because the facility meets the prevailing
 * wage and apprenticeship requirements of section 45(b)(7)(A), you must
 * complete and attach to your tax return Form 7220"
 * (irs-7210-inst-2025::sec::what-s-new::b01). The check itself is the one every
 * credit form shares (7220/creditCheck.ts). While the facility waits for its
 * Form 7220 (or for the answer that says whether it needs one), the copy prints
 * Part I only: lines 6a to 12 are blank, base credit included. A declined or
 * mismatched Form 7220 makes only line 10 a gap (and line 12 and Form 3800
 * line 1g, which read it): lines 6a to 9, the base credit, stay.
 */

import type { CleanHydrogenFacilityFactValue } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import { form7220CheckFor, form7220Inputs, type Form7220Inputs } from "../7220/creditCheck.js";
import { APPRENTICESHIP_START, increasedCredit, partICells } from "./facility.js";
import type { Form7210Copy } from "./filingInfo.js";

/* Line 6 of the Form 7220 for a Form 7210 facility (irs-7220-face-2025::sec::face-part-i::b01). */
export const FORM_7220_LINE_6 = "7210";
const CREDIT_FORM = "Form 7210 facility";

/* Whether a facility needs a Form 7220: yes, no, or waits on its own fact for the answer that decides. */
export type Form7220Need = "needed" | "not_needed" | "waits";

/*
 * DECISION (2026-12-16, by the author, 7210-1): a facility whose construction
 * began before January 29, 2023 needs a Form 7220 only in a year with an
 * alteration or repair; one built from that date needs it in every year that
 * claims the increase.
 * - Form 7210, line 5: "For each qualified clean hydrogen production facility
 *   or modification to an existing facility (a) that began construction on or
 *   after January 29, 2023; or (b) an alteration or repair that occurs at a
 *   facility after January 29, 2023, the construction of which began before
 *   January 29, 2023, you must file Form 7220 if you are claiming the increased
 *   credit amount" (irs-7210-inst-2025::sec::line-5::b02, item 3).
 * - Form 7220: "If you're claiming the increased credit or deduction amounts
 *   and satisfy the BOC or the One Megawatt exception, you're not required to
 *   file Form 7220" (irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01).
 * The engine follows Form 7210, the form's own instructions: section 45V gives
 * a facility begun before the guidance date the increase only when it meets
 * the prevailing wage requirements "with respect to alteration or repair of
 * such facility which occurs after such date" (section 45V(e)(2)(A)(ii)), so it
 * has no full beginning-of-construction exception. Such a facility waits on its
 * own fact for alterationOrRepairThisYear; with none in the year it needs no
 * Form 7220, as Form 7220's yearly form reports "ongoing compliance with the
 * prevailing wage requirements for alterations or repairs"
 * (irs-7220-inst-2025::sec::purpose-of-form::b02). Section 45V has no One
 * Megawatt exception (section 45V(e)). A facility built from January 29, 2023
 * files the yearly Form 7220 in every year of the 10-year credit period that
 * claims the increase, not only the year in service.
 */
export function form7220Need(value: CleanHydrogenFacilityFactValue): Form7220Need {
  if (increasedCredit(value) !== true) return "not_needed";
  if (value.constructionBegan >= APPRENTICESHIP_START) return "needed";
  if (value.alterationOrRepairThisYear === undefined) return "waits";
  return value.alterationOrRepairThisYear ? "needed" : "not_needed";
}

/* What every facility reads once: the Forms 7220 stated, and the decision whether they file. */
export const form7210PwaInputs = (inputs: ResolverInputs): Form7220Inputs =>
  form7220Inputs(inputs.facts, inputs.decisionByKey);

const LINE_10 = "0.line.10_increased_credit_amount";

const isGap = (value: unknown): boolean => typeof value === "object" && value !== null;

/* A copy that prints Part I only and asks for `asks`, or for its own fact when undefined. */
const waitingCopy = (
  copy: Form7210Copy,
  facility: CleanHydrogenFacilityFactValue,
  asks: string | undefined,
): Form7210Copy => ({ key: copy.key, cells: partICells(facility), facility, waiting: true, asks });

/*
 * The copy after the Form 7220 check. A copy that waits or whose line 10 is
 * already a gap stays as it is (a gap or another missing answer comes first).
 * A facility begun before January 29, 2023 with no answer on an alteration or
 * repair waits on its own fact. Without a covering Form 7220 the copy waits
 * and asks for the pwa.facility key; a declined or mismatched Form 7220 makes
 * line 10 (and so line 12 and Form 3800 line 1g) a gap.
 */
export function withForm7220(copy: Form7210Copy, pwa: Form7220Inputs): Form7210Copy {
  const facility = copy.facility;
  if (copy.waiting || facility === undefined || isGap(copy.line10)) return copy;
  const need = form7220Need(facility);
  if (need === "waits") return waitingCopy(copy, facility, undefined);
  if (need === "not_needed") return copy;
  const check = form7220CheckFor(copy.key, FORM_7220_LINE_6, CREDIT_FORM, pwa);
  if (check.wait !== undefined) return waitingCopy(copy, facility, check.wait);
  if (check.gap === undefined) return copy;
  const gap = unsupported(check.gap);
  return { ...copy, cells: { ...copy.cells, [LINE_10]: gap }, line10: gap };
}
