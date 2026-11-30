/*
 * A section 962 election: a U.S. shareholder of a controlled foreign
 * corporation elects to be taxed at corporate rates on the section 951(a) and
 * 951A inclusions. The engine does not compute that tax; this module says
 * whether the return has the election, so the lines it changes show a gap.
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

type Info = Pick<BaseFilingInfo, "mustFile">;

const files = (info: Info, formId: string) => info.mustFile?.[formId]?.value === true;

/* True when Form 1118 or Form 8993 files: an individual files either only with a section 962 election. */
export const hasSection962Election = (info: Info): boolean =>
  files(info, "form-1118") || files(info, "form-8993");

/* Form 1040 line 16's part for the election (irs-1040-inst-2025::sec::line-16::b01). */
export const SECTION_962_TAX_REASON =
  "The return has a section 962 election (Form 1118 or Form 8993 files): the tax at corporate " +
  "rates on the section 951(a) and 951A inclusions, less the Form 1118 credit, goes on line 16 " +
  'with box 3, "962" and a statement, and the engine does not compute it.';

/*
 * Schedule 1 lines 8n and 8o with the election: "do not report that income on
 * line 8n or 8o, as applicable. Instead, report the tax with respect to the
 * section 962 election on Form 1040 or 1040-SR, line 16"
 * (irs-1040-inst-2025::sec::line-8o::b01).
 */
export const section962InclusionReason = (line: "8n" | "8o", source: string): string =>
  `The return has a section 962 election (Form 1118 or Form 8993 files): the ${source} ` +
  `inclusion does not go on line ${line}; its tax goes on Form 1040 line 16, which the engine ` +
  "does not compute.";
