/*
 * Form 6251 line 10 before the foreign tax credit comes off
 * (irs-6251-inst-2025::sec::line-10::b01–b02): Form 1040 line 16 (refigured
 * without Schedule J, schedule-j/form.ts), less any Form 4972 tax, plus
 * Schedule 2 line 1z, less "any negative amount reported on Form 8978, line 14
 * (treated as a positive number)" (federal/8978/receivers.ts). Read by full
 * field id. Line 10 takes Schedule 3 line 1 off it (foreignTaxCredit.ts); the
 * regular Form 1116 reads it to test its adjustment exception against the
 * AMT (1116/amtException.ts), so it imports nothing that figures the credit.
 */

import { numberOrBlank, sum } from "../../money.js";
import type { Unsupported } from "../../types.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import { negativeReportingYearTax } from "../8978/receivers.js";
import { scheduleJRefigure } from "../schedule-j/form.js";

type Accessor = { readonly [fieldId: string]: unknown };

export interface RegularTaxBeforeCredit {
  /* Line 16 less Form 4972 tax, plus Schedule 2 line 1z. */
  tax: number;
  /* The negative Form 8978 line 14, as a positive number; 0 with none. */
  partnerReduction: number;
}

export function regularTaxBeforeCredit(
  form: Accessor,
  info: Form1116FilingInfo,
): RegularTaxBeforeCredit | Unsupported | undefined {
  const reported = numberOrBlank(form["form-1040.line.16"]);
  if (reported === undefined) return undefined;
  const refigure = scheduleJRefigure(form, info);
  if (refigure === undefined || typeof refigure === "object") return refigure;
  const partnerReduction = negativeReportingYearTax(info);
  if (typeof partnerReduction !== "number") return partnerReduction;
  const form4972Tax = info.mustFile?.["form-4972"]?.value === true ? info.form4972Tax : 0;
  const tax = sum(
    reported + refigure,
    -sum(form4972Tax),
    form["schedule-2.0.line.1z_total_lines_1a_through_1y"],
  );
  return { tax, partnerReduction };
}
