/*
 * Column (f) of Part I: "the amount of the item(s)" (irs-8275r-inst-2025::sec::
 * part-i::b02). An item that is a whole line the engine computes names that
 * line (amountFieldId), and column (f) reads it, so the disclosure can never
 * show another number than the return. Any other item states its amount.
 */

import { readIfPrinted, type FormAccessor } from "../../defineForm.js";
import { bindingKind } from "../../engine.js";
import type { RegulationDisclosureItem } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";

/* The full field ids of the federal forms: "form-1040.0.line.11", "schedule-c.0.line.16b". */
const FEDERAL_FORM_PREFIXES = ["form-", "schedule-"];
const THIS_FORM = "form-8275-r.";

export const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && (value as Unsupported | null)?.unsupported === true;

/* A field id names a line the engine computes: a federal form other than this one, with a rule. */
export function namesComputedLine(fieldId: string): boolean {
  const federal = FEDERAL_FORM_PREFIXES.some((prefix) => fieldId.startsWith(prefix));
  return federal && !fieldId.startsWith(THIS_FORM) && bindingKind(fieldId) === "binding";
}

/* The form of a full field id: "schedule-c" of "schedule-c.0.line.16b". */
const formIdOf = (fieldId: string): string => fieldId.split(".")[0] ?? fieldId;

/*
 * The item's amount in whole dollars. A named line that the engine does not
 * compute, that holds no number, or whose form is not on this return, is a
 * gap: the item must state its amount ("Be sure to provide all of the
 * information requested", irs-8275r-inst-2025::sec::specific-instructions::b01).
 * A named line that is blank leaves column (f) blank (QUESTIONS.md item 3); a
 * named line that is a gap leaves it blank behind that gap (gapsOnRead.ts).
 */
export function itemAmount(
  form: FormAccessor<object>,
  item: Partial<RegulationDisclosureItem>,
  files: (formId: string) => boolean,
): number | Unsupported | undefined {
  const fieldId = item.amountFieldId;
  if (fieldId === undefined) return roundDollars(item.amount);
  if (!namesComputedLine(fieldId)) {
    return unsupported(
      `Column (f) names ${fieldId}, which is not a line the engine computes; state the amount instead.`,
    );
  }
  if (!files(formIdOf(fieldId))) {
    return unsupported(
      `Column (f) names ${fieldId}, a line of a form that is not on this return; state the amount instead.`,
    );
  }
  // The taxpayer names the line, so the id can be one that no form has: it reads as a blank.
  const value = readIfPrinted(form, fieldId);
  if (value === undefined) return undefined;
  if (typeof value !== "number") {
    return unsupported(
      `Column (f) names ${fieldId}, a line that holds no amount; state the amount instead.`,
    );
  }
  return roundDollars(value);
}
