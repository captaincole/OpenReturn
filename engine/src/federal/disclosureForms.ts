/*
 * The forms that disclose something about the return itself: Form 8886 (each
 * reportable transaction). Forms 8275 and 8275-R (a position the return takes)
 * belong to this group too. federal/laterForms.ts joins this group with the
 * others. A new disclosure form adds its type and resolver here, one line
 * each, not to filingInfo.ts.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form8886FilingInfo } from "./8886/filingInfo.js";
import { resolve8886Info } from "./8886/resolveInfo.js";

export type DisclosureFormsFilingInfo = Form8886FilingInfo;

export const DISCLOSURE_FORMS_RESOLVERS: ReadonlyArray<(inputs: ResolverInputs) => BaseFilingInfo> =
  [resolve8886Info];
