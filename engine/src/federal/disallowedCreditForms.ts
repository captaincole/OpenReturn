/*
 * The forms for the credits that the IRS checks most and denies most: Form
 * 8862, which claims the EIC, the child tax credits or the AOTC again after a
 * denial, and Form 8867, the paid preparer's due diligence checklist for the
 * same credits and head of household filing status. They are joined here and
 * in laterForms.ts, so filingInfo.ts stays under its line limit. A new form of
 * this kind adds its type and resolver here.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form8862FilingInfo } from "./8862/filingInfo.js";
import { resolve8862Info } from "./8862/resolveInfo.js";
import type { Form8867FilingInfo } from "./8867/filingInfo.js";
import { resolve8867Info } from "./8867/resolveInfo.js";

export type DisallowedCreditFormsFilingInfo = Pick<Form8862FilingInfo, "form8862"> &
  Pick<Form8867FilingInfo, "form8867">;

export const DISALLOWED_CREDIT_FORMS_RESOLVERS: ReadonlyArray<
  (inputs: ResolverInputs) => BaseFilingInfo
> = [resolve8862Info, resolve8867Info];
