/*
 * The foreign tax credit forms that have rules after filingInfo.ts reached
 * its line limit: Schedule C (Form 1116), Foreign Tax Redeterminations. Form
 * 1116 itself is in filingInfo.ts. They are joined here, and laterForms.ts
 * takes them as one. A new form of this group adds its type and resolver here.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form1116ScheduleCFilingInfo } from "./1116-schedule-c/filingInfo.js";
import { resolve1116ScheduleCInfo } from "./1116-schedule-c/resolveInfo.js";

export type ForeignTaxFormsFilingInfo = Form1116ScheduleCFilingInfo;

export const FOREIGN_TAX_FORMS_RESOLVERS: ReadonlyArray<
  (inputs: ResolverInputs) => BaseFilingInfo
> = [resolve1116ScheduleCInfo];
