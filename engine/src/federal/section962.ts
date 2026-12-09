/*
 * A section 962 election: a U.S. shareholder of a controlled foreign
 * corporation elects to be taxed at corporate rates on the section 951(a) and
 * 951A inclusions. This module says whether the return has the election; its
 * tax is in section962Tax.ts.
 *
 * The engine prepares only an individual's return, and an individual files
 * each of two forms only with the election:
 * - Form 1118: "individuals must complete and attach a Form 1118 to their
 *   income tax return if they make the election under section 962 to be taxed
 *   at corporate rates on the amount they must include in gross income under
 *   sections 951(a) and 951A" (irs-1118-inst-2025::sec::who-must-file::b02).
 * - Form 8993: "All domestic corporations (and U.S. individual shareholders of
 *   controlled foreign corporations (CFCs) making a section 962 election (962
 *   electing individual)) must use Form 8993", and "The deduction is allowed
 *   only to domestic corporations ... and section 962 electing individuals"
 *   (irs-8993-inst-2025::sec::who-must-file::b01).
 * So the return has the election when either form files. No fact or decision
 * of its own carries it.
 */

import type { BaseFilingInfo } from "../baseFilingInfo.js";
import { getForm1118FilerFact } from "../facts/index.js";

type Info = Pick<BaseFilingInfo, "mustFile"> & {
  form1118?: { electsCredit?: boolean };
  form1118ElectsCredit?: boolean;
};

const files = (info: Info, formId: string) => info.mustFile?.[formId]?.value === true;

/* True when Form 1118 files in credit mode (excluding non-credit Schedule A + Schedule J-only filings). */
const filesCredit1118 = (info: Info): boolean =>
  files(info, "form-1118") &&
  info.form1118ElectsCredit !== false &&
  info.form1118?.electsCredit !== false;

/* True when Form 1118 (in credit mode) or Form 8993 files: an individual files either only with a section 962 election. */
export const hasSection962Election = (info: Info): boolean =>
  filesCredit1118(info) || files(info, "form-8993");

/*
 * The same test from the decisions, for a resolver that has no filing info:
 * Form 1118 files for a credit only by its decision (and not when filer.electsCredit
 * is false), and Form 8993 by its decision or, with Form 1118, by a GILTI
 * inclusion (federal/8993/resolveInfo.ts).
 */
export const section962ElectionDecided = (inputs: {
  decisionByKey: ReadonlyMap<string, unknown>;
  facts?: ReadonlyArray<{ key: string; value: unknown; category: string }>;
}): boolean => {
  const filer = inputs.facts ? getForm1118FilerFact(inputs.facts) : undefined;
  const credit1118 =
    inputs.decisionByKey.get("decisions.scope.must_file_1118") === true &&
    filer?.electsCredit !== false;
  return credit1118 || inputs.decisionByKey.get("decisions.scope.must_file_8993") === true;
};
