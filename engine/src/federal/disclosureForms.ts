/*
 * The forms that disclose a position or a transaction on the return: Form 8275
 * (an item or position not otherwise adequately disclosed). federal/laterForms.ts
 * joins this group with the others. A new disclosure form adds its type and
 * resolver here, not to filingInfo.ts.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form8275FilingInfo } from "./8275/filingInfo.js";
import { resolve8275Info } from "./8275/resolveInfo.js";

export type DisclosureFormsFilingInfo = Form8275FilingInfo;

export const DISCLOSURE_FORMS_RESOLVERS: ReadonlyArray<(inputs: ResolverInputs) => BaseFilingInfo> =
  [resolve8275Info];
