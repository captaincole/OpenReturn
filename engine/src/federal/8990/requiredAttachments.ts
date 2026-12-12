/*
 * The documents a Form 8990 needs with the return. Schedule A column (c):
 * "Reduce the current year excess business interest expense by the amount of
 * negative section 163(j) expense ... and attach a statement to the Form 8990
 * identifying the partnership name and amount of negative 163(j) expense";
 * column (d): "Increase the prior year carryover by the amount of negative
 * section 163(j) expense that is no longer suspended ... Attach a statement to
 * the Form 8990 identifying the partnership name and a description of the
 * adjustments and the amounts" (irs-8990-inst-2025::sec::part-i::b02). One
 * statement for each partnership whose row the basis changes (basisLimit.ts,
 * law audit 8990-F30). The taxpayer writes it.
 */

import type { AttachmentNeed, DeclaredAttachment } from "../../requiredAttachments.js";
import type { Form8990FilingInfo } from "./filingInfo.js";

const PART_I = "irs-8990-inst-2025::sec::part-i::b02";

/* "k1.partnership.<id>" names its K-1 by the id. */
const idOf = (k1Key: string): string => k1Key.slice(k1Key.lastIndexOf(".") + 1);

function negativeExpenseStatements(info: Form8990FilingInfo): AttachmentNeed[] {
  return (info.form8990?.scheduleA ?? []).flatMap(({ key, name, row }) => {
    const changed = row.negativeExpense;
    if (changed === undefined || (changed.thisYear === 0 && changed.freed === 0)) return [];
    return [{ instance: idOf(key), about: name }];
  });
}

export const form8990Attachments: ReadonlyArray<DeclaredAttachment<Form8990FilingInfo>> = [
  {
    id: "form-8990.negative-section-163j-expense",
    title:
      "Statement of negative section 163(j) expense: the partnership's name and the amounts that change Schedule A columns (c) and (d)",
    kind: "taxpayer_statement",
    source: PART_I,
    requiredFor: negativeExpenseStatements,
  },
];
