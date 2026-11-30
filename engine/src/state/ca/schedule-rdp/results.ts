/*
 * The worksheet's cells for its own bindings and for the forms that take its
 * results: Form 540 line 13 and Schedule CA (540) column A.
 */

import type { FormAccessor } from "../../../defineForm.js";
import type { LineAmount } from "../../../lineAmount.js";
import type { ScheduleRdpFilingInfo } from "./filingInfo.js";
import type { RdpColumn } from "./lines.js";
import { worksheetInput } from "./sources.js";
import { cellKey, rdpWorksheet } from "./worksheet.js";

/* One cell of the worksheet: blank while the worksheet does not file or waits. */
export function rdpCell(
  form: FormAccessor<unknown>,
  info: ScheduleRdpFilingInfo,
  line: string,
  column: RdpColumn,
): LineAmount {
  const input = worksheetInput(form, info);
  return input ? rdpWorksheet(input).get(cellKey(line, column)) : undefined;
}

/*
 * Form 540 line 13: "Transfer the amount from the California RDP Adjustments
 * Worksheet, line 27, column D" (ftb-pub-737-2025::sec::line-27-total::b01).
 */
export const rdpFederalAgi = (form: FormAccessor<unknown>, info: ScheduleRdpFilingInfo) =>
  rdpCell(form, info, "c27", "d");
