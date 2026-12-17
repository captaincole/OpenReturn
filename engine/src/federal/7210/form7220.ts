/*
 * The Form 7220 a Form 7210 facility needs. "If you are claiming the increased
 * credit amount on Part IV, line 10, because the facility meets the prevailing
 * wage and apprenticeship requirements of section 45(b)(7)(A), you must
 * complete and attach to your tax return Form 7220"
 * (irs-7210-inst-2025::sec::what-s-new::b01). The check itself is the one every
 * credit form shares (7220/creditCheck.ts). Only line 10 depends on it: lines
 * 6a to 9 are the base credit.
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

/*
 * DECISION (2026-12-16, by the author, 7210-1): a facility whose construction
 * began before January 29, 2023 checks line 5 with no Form 7220.
 * - Form 7210, line 5: "You must file Form 7220 to substantiate that you meet
 *   the prevailing wage requirements and to claim the increased credit amount"
 *   (irs-7210-inst-2025::sec::line-5::b01).
 * - Form 7220: "If you're claiming the increased credit or deduction amounts
 *   and satisfy the BOC or the One Megawatt exception, you're not required to
 *   file Form 7220" (irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01);
 *   Form 7210 names Form 7220 for the increase "because the facility meets the
 *   prevailing wage and apprenticeship requirements" (what-s-new::b01), the
 *   branch for construction from January 29, 2023.
 * The engine follows Form 7220, as Form 3468 (7220-6) and Form 7211 (7211-1)
 * do. Section 45V has no One Megawatt exception (section 45V(e)), so a
 * facility built from January 29, 2023 always needs one. The yearly Form 7220
 * (irs-7220-inst-2025::sec::purpose-of-form::b02) is needed in every year of
 * the 10-year credit period that claims the increase, not only the year in
 * service: the prevailing wage test is applied "to such taxable year in which
 * the alteration or repair ... occurs" (section 45V(e)(3)(A)).
 */
export const needsForm7220 = (value: CleanHydrogenFacilityFactValue): boolean =>
  increasedCredit(value) === true && value.constructionBegan >= APPRENTICESHIP_START;

/* What every facility reads once: the Forms 7220 stated, and the decision whether they file. */
export const form7210PwaInputs = (inputs: ResolverInputs): Form7220Inputs =>
  form7220Inputs(inputs.facts, inputs.decisionByKey);

const LINE_10 = "0.line.10_increased_credit_amount";

const isGap = (value: unknown): boolean => typeof value === "object" && value !== null;

/*
 * The copy after the Form 7220 check. A copy that waits or whose line 10 is
 * already a gap stays as it is (a gap or another missing answer comes first).
 * Without a covering Form 7220 the copy waits and asks for the pwa.facility
 * key; a declined or mismatched Form 7220 makes line 10 (and so line 12 and
 * Form 3800 line 1g) a gap.
 */
export function withForm7220(copy: Form7210Copy, pwa: Form7220Inputs): Form7210Copy {
  const facility = copy.facility;
  if (copy.waiting || facility === undefined || isGap(copy.line10)) return copy;
  if (!needsForm7220(facility)) return copy;
  const check = form7220CheckFor(copy.key, FORM_7220_LINE_6, CREDIT_FORM, pwa);
  if (check.wait !== undefined) {
    return {
      key: copy.key,
      cells: partICells(facility),
      facility,
      waiting: true,
      asks: check.wait,
    };
  }
  if (check.gap === undefined) return copy;
  const gap = unsupported(check.gap);
  return { ...copy, cells: { ...copy.cells, [LINE_10]: gap }, line10: gap };
}
