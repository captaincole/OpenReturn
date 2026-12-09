/*
 * What Schedule 2 and Form 1040 read from Form 8962: whether excess APTC
 * repayment (line 29, Schedule 2 line 1a) is still waiting. Gaps on Form 8962
 * propagate automatically through gapsOnRead.ts.
 */

import type { BaseFilingInfo } from "../../filingInfo.js";
import { numberOrBlank } from "../../money.js";

type ReturnFields = { readonly [fieldId: string]: unknown };

const LINE_26 = "form-8962.0.line.26_net_ptc";
const LINE_27 = "form-8962.0.line.27_excess_advance_ptc";
const LINE_29 = "form-8962.0.line.29_excess_advance_ptc_repayment";

/*
 * True while Form 8962 files and its excess APTC repayment is not yet settled:
 * neither line 26 (net PTC or 0) nor line 27 (excess APTC) is figured, or line
 * 27 is figured and line 29 is still blank. Schedule 2 lines 1z and 3 and Form
 * 1040 line 18 wait with it rather than add line 1a as 0.
 */
export function form8962RepaymentWaits(form: ReturnFields, info: BaseFilingInfo): boolean {
  if (info.mustFile?.["form-8962"]?.value !== true) return false;
  const line26 = numberOrBlank(form[LINE_26]);
  const line27 = numberOrBlank(form[LINE_27]);
  if (line26 === undefined && line27 === undefined) return true;
  return line27 !== undefined && numberOrBlank(form[LINE_29]) === undefined;
}
