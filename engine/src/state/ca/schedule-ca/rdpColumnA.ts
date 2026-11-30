/*
 * Schedule CA (540) on a registered domestic partner filing. Column A takes
 * the California RDP Adjustments Worksheet: "Transfer the amounts from column
 * D, Section A, line 1a through line 7a, and Sections B and C, line 1 through
 * line 27 to Schedule CA (540), Part I ... column A"
 * (ftb-pub-737-2025::sec::line-27-total::b01). The worksheet names its lines
 * as Schedule CA does, so line 1a's column A is the worksheet's line 1a,
 * column D; lines 2a to 6a take the sum of the TP1 and TP2 boxes.
 *
 * Columns B and C and Part II are named gaps on such a filing: they need the
 * other partner's California adjustments and the partners' combined federal
 * Schedule A ("Complete a federal Schedule A (Form 1040) for each taxpayer.
 * Combine the line items", ftb-pub-737-2025::sec::part-ii-adjustments-to-federal::b01),
 * which the engine does not hold (schedule-rdp/QUESTIONS.md). The header stays.
 */

import type { FormAccessor } from "../../../defineForm.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { unsupported } from "../../../types.js";
import type { ScheduleRdpFilingInfo } from "../schedule-rdp/filingInfo.js";
import { filesScheduleRdp, withRdpFilingGaps } from "../schedule-rdp/rdpFiling.js";
import { rdpCell } from "../schedule-rdp/results.js";
import { WORKSHEET_LINES } from "../schedule-rdp/rows.js";

const PARTNER_CALIFORNIA_ADJUSTMENTS =
  "An RDP filing: Schedule CA (540) columns B and C and Part II need the other partner's California adjustments and the partners' combined federal Schedule A, which the engine does not hold; column A takes Schedule RDP column D.";

const COLUMN_A_SUFFIX = "_federal";
const LINE_MARK = ".line.";
const HEADER_MARK = ".header.";

/* The worksheet line a column A field takes: "0.line.1a_federal" takes line 1a. */
function worksheetLineOf(key: string): string | undefined {
  if (!key.endsWith(COLUMN_A_SUFFIX) || !key.includes(LINE_MARK)) return undefined;
  const line = key.slice(key.indexOf(LINE_MARK) + LINE_MARK.length, -COLUMN_A_SUFFIX.length);
  return WORKSHEET_LINES.has(line) ? line : undefined;
}

type AnyBinding = (form: FormAccessor<never>, info: BaseFilingInfo) => unknown;

/* A column A field on an RDP filing reads the worksheet; on every other return it keeps its rule. */
function fromWorksheet(line: string, otherwise: AnyBinding): AnyBinding {
  return (form, info) =>
    filesScheduleRdp(info)
      ? rdpCell(form, info as ScheduleRdpFilingInfo, line, "d")
      : otherwise(form, info);
}

/*
 * Schedule CA (540)'s spec on an RDP filing. A column A field the engine
 * leaves unsupported on other returns becomes a binding with the same gap
 * there, so the worksheet's amount reaches it on an RDP filing.
 */
export function withRdpColumnA<TBindings extends object>(
  bindings: TBindings,
  unsupportedFields: Readonly<Record<string, string>>,
): { bindings: TBindings; unsupported: Record<string, string> } {
  const keeps = (key: string) => key.includes(HEADER_MARK);
  const gapped = withRdpFilingGaps(bindings, keeps, () => PARTNER_CALIFORNIA_ADJUSTMENTS);
  const columnA = Object.entries(gapped).map(([key, bind]) => {
    const line = worksheetLineOf(key);
    return [key, line === undefined || !bind ? bind : fromWorksheet(line, bind as AnyBinding)];
  });
  const stillUnsupported: Record<string, string> = {};
  const nowBound: Array<[string, AnyBinding]> = [];
  for (const [key, reason] of Object.entries(unsupportedFields)) {
    const line = worksheetLineOf(key);
    if (line === undefined) stillUnsupported[key] = reason;
    else nowBound.push([key, fromWorksheet(line, () => unsupported(reason))]);
  }
  return {
    bindings: Object.fromEntries([...columnA, ...nowBound]) as TBindings,
    unsupported: stillUnsupported,
  };
}
