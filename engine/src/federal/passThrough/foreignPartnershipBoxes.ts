/*
 * Schedule K-1 (Form 8865): its boxes 1 to 21 are the Form 1065 K-1's. "In box
 * 11 and boxes 13 through 21, identify each item by entering a code ... These
 * codes are identified in List of Codes Used for Schedule K-1 (Form 8865)
 * ... Information concerning each of the boxes and codes is available in the
 * Partner's Instructions for Schedule K-1 (Form 1065)"
 * (irs-8865-inst-2025::sec::item-a2::b02). So the table is the Form 1065 K-1's
 * rows, one source for each rule, less the codes the Form 8865 list does not
 * give that meaning.
 */

import type { BoxRow, BoxTable } from "./boxTable.js";
import { PARTNERSHIP_BOXES } from "./partnershipBoxes.js";

/*
 * DECISION (2026-12-10, by the author, passThrough-2): the codes that the
 * List of Codes Used for Schedule K-1 (Form 8865) leaves out or reserves are
 * not read with their Form 1065 meaning. Text A, item-a2::b02: "Information concerning
 * each of the boxes and codes is available in the Partner's Instructions for
 * Schedule K-1 (Form 1065)". Text B, the list itself: box 19 has only "Code A.
 * Cash and marketable securities", "Code B. Distribution subject to section
 * 737" and "Code C. Other property" (code-g-contributions-100::b07); box 20
 * goes from "Code V. Unrelated business taxable income" to "Code X. Reserved
 * for future use", and "Codes AZ through BD. Reserved for future use"
 * (::b08, ::b09). The engine follows text B: such a code on a Schedule K-1
 * (Form 8865) is not_modeled, so the K-1 is a gap that names it, because a
 * code the form's own list reserves may not mean what the Form 1065 K-1's
 * code means.
 */
const NOT_ON_THE_FORM_8865_LIST: ReadonlyArray<{ box: string; code: string }> = [
  { box: "19", code: "D" },
  { box: "19", code: "F" },
  { box: "19", code: "G" },
  { box: "20", code: "W" },
  { box: "20", code: "X" },
  { box: "20", code: "AZ" },
];

const onTheList = (row: BoxRow): boolean =>
  !NOT_ON_THE_FORM_8865_LIST.some((left) => left.box === row.box && left.code === row.code);

export const FOREIGN_PARTNERSHIP_BOXES: BoxTable = PARTNERSHIP_BOXES.filter(onTheList);
