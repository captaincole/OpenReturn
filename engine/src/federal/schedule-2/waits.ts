/*
 * Schedule 2 lines that wait for an answer while their totals would count them
 * as 0: Schedule H's line 26 (line 9), an installment sale's line 14 or 15
 * answer (installmentInterest.ts), and line 17h's interest. Line 21, Form 1040
 * line 24 and Form 2210 Part I wait with them.
 */

import type { BaseFilingInfo } from "../../filingInfo.js";
import { householdEmploymentTaxesWait } from "../schedule-h/results.js";
import type { Schedule2StatedLines } from "./resolveInfo.js";

type ReturnFields = { readonly [fieldId: string]: unknown };
type Info = BaseFilingInfo & { schedule2StatedLines?: Schedule2StatedLines };

/* A line from facts waits for its answer (resolveInfo.ts). */
export const ownLinesWait = (info: Info): boolean =>
  info.schedule2StatedLines?.installmentWaits === true ||
  info.schedule2StatedLines?.line17hWaits === true;

/* Line 21 waits: a total of Part II would count a waiting line as 0. */
export const otherTaxesWait = (form: ReturnFields, info: Info): boolean =>
  householdEmploymentTaxesWait(form) || ownLinesWait(info);
