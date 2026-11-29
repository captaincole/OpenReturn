/*
 * The forms that decide who claims a dependent, or that elect for a child:
 * Form 8332 (the custodial parent's release, or its revocation), Form 2120 (a
 * multiple support agreement for a qualifying relative) and Form 4547 (the
 * Trump account elections for a child). federal/laterForms.ts joins this group
 * with the others. A new form of this kind adds its type and resolver here,
 * not to filingInfo.ts.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form2120FilingInfo } from "./2120/filingInfo.js";
import { resolve2120Info } from "./2120/resolveInfo.js";
import type { Form4547FilingInfo } from "./4547/filingInfo.js";
import { resolve4547Info } from "./4547/resolveInfo.js";
import type { Form8332FilingInfo } from "./8332/filingInfo.js";
import { resolve8332Info } from "./8332/resolveInfo.js";

export type ChildClaimFormsFilingInfo = Form8332FilingInfo &
  Form2120FilingInfo &
  Form4547FilingInfo;

export const CHILD_CLAIM_FORMS_RESOLVERS: ReadonlyArray<
  (inputs: ResolverInputs) => BaseFilingInfo
> = [resolve8332Info, resolve2120Info, resolve4547Info];
