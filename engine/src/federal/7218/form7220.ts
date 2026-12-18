/*
 * The Form 7220 a Form 7218 facility needs. "If you checked 'Yes' on line 7
 * and are using an increased applicable amount on Part III, column (g), you
 * must also file Form 7220 ... File a separate Form 7220 for each qualified
 * facility for which you are claiming increased credit amounts"
 * (irs-7218-inst-2025::sec::line-7::b01; also what-s-new::b01). The check
 * itself is the one every credit form shares (7220/creditCheck.ts).
 *
 * The increased amount is column (g) of each row; column (h), line 25 and
 * Part II lines 1 and 3 follow from it. Part I and columns (a) to (f) do not.
 */

import type { CleanFuelFacilityFactValue } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { form7220CheckFor, form7220Inputs, type Form7220Inputs } from "../7220/creditCheck.js";
import { LINE_25, PART_II_FIELDS, rowCellKey, type Cells } from "./cells.js";
import type { Form7218Copy } from "./copies.js";
import { PART_III_ROWS } from "./lines.js";

/* Line 6 of the Form 7220 for a Form 7218 facility (irs-7220-face-2025::sec::face-part-i::b01). */
export const FORM_7220_LINE_6 = "7218";
const CREDIT_FORM = "Form 7218 facility";

/*
 * DECISION (2026-12-16, by the author, 7218-1): every facility that answers
 * line 7 Yes needs a Form 7220, in every year it claims the increased amount,
 * whatever the date its construction began or its size.
 * - Form 7220: "If you're claiming the increased credit or deduction amounts
 *   and satisfy the BOC or the One Megawatt exception, you're not required to
 *   file Form 7220" (irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01).
 * - Form 7218: "If you checked 'Yes' on line 7 and are using an increased
 *   applicable amount on Part III, column (g), you must also file Form 7220"
 *   (irs-7218-inst-2025::sec::line-7::b01), with no exception.
 * The engine follows Form 7218: section 45Z has neither exception. The
 * increase is for a facility "which satisfies the requirements under
 * paragraphs (6) and (7) of subsection (f)" (section 45Z(a)(2)(B)); a facility
 * placed in service before 2025 is only spared the wage rules for its
 * construction (section 45Z(f)(6)(B); prevailing-wage-requirements::b01), not
 * the Form 7220. The fact has no answer for either exception to read.
 */
export const needsForm7220 = (value: CleanFuelFacilityFactValue): boolean =>
  value.meetsWageAndApprenticeship;

/* What every facility reads once: the Forms 7220 stated, and the decision whether they file. */
export const form7218PwaInputs = (inputs: ResolverInputs): Form7220Inputs =>
  form7220Inputs(inputs.facts, inputs.decisionByKey);

/* The cells that carry the increased amount: column (g) and (h) of each printed row, line 25, Part II lines 1 and 3. */
function increasedCellKeys(cells: Cells): string[] {
  const rows = Array.from({ length: PART_III_ROWS }, (_, index) => index + 1);
  const rowKeys = rows.flatMap((row) => [rowCellKey(row, "g"), rowCellKey(row, "h")]);
  const printed = rowKeys.filter((key) => cells[key] !== undefined);
  return [...printed, LINE_25, PART_II_FIELDS.line1, PART_II_FIELDS.line3];
}

const withIncreased = (cells: Cells, value: Unsupported | undefined): Cells => ({
  ...cells,
  ...Object.fromEntries(increasedCellKeys(cells).map((key) => [key, value])),
});

const isGap = (value: unknown): boolean => typeof value === "object" && value !== null;

/*
 * The copy after the Form 7220 check. A copy that waits on its own answer, or
 * whose line 3 is already a gap, stays as it is (a gap or another missing
 * answer comes first). Without a covering Form 7220 the copy waits, asks for
 * the pwa.facility key, and leaves the increased cells blank; a declined or
 * mismatched Form 7220 makes them gaps, and so Form 3800 line 1q.
 */
export function withForm7220(
  copy: Form7218Copy,
  value: CleanFuelFacilityFactValue,
  pwa: Form7220Inputs,
): Form7218Copy {
  if (copy.waiting || isGap(copy.line3) || !needsForm7220(value)) return copy;
  const check = form7220CheckFor(copy.key, FORM_7220_LINE_6, CREDIT_FORM, pwa);
  if (check.wait !== undefined) {
    const cells = withIncreased(copy.cells, undefined);
    return { key: copy.key, cells, waiting: true, asks: check.wait };
  }
  if (check.gap === undefined) return copy;
  const gap = unsupported(check.gap);
  return { ...copy, cells: withIncreased(copy.cells, gap), line3: gap };
}
