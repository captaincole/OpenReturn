/*
 * The forms that carry a foreign tax credit from year to year: Schedule B
 * (Form 1116), the Foreign Tax Carryover Reconciliation Schedule. Form 1116
 * itself is in filingInfo.ts. federal/laterForms.ts joins this group with the
 * others. A new carryover form adds its type and resolver here, not to
 * filingInfo.ts.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form1116ScheduleBFilingInfo } from "./1116-schedule-b/filingInfo.js";
import { resolve1116ScheduleBInfo } from "./1116-schedule-b/resolveInfo.js";

export type ForeignTaxCarryoverFormsFilingInfo = Form1116ScheduleBFilingInfo;

export const FOREIGN_TAX_CARRYOVER_FORMS_RESOLVERS: ReadonlyArray<
  (inputs: ResolverInputs) => BaseFilingInfo
> = [resolve1116ScheduleBInfo];
