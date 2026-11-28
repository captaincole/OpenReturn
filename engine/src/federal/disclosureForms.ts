/*
 * The forms that disclose a position or a transaction on the return: Form 8275
 * (an item or position not otherwise adequately disclosed), Form 8275-R (a
 * position contrary to a regulation) and Form 8886 (each reportable
 * transaction). federal/laterForms.ts joins this group with the others. A new
 * disclosure form adds its type and resolver here, one line each, not to
 * filingInfo.ts.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form8275RFilingInfo } from "./8275-r/filingInfo.js";
import { resolve8275RInfo } from "./8275-r/resolveInfo.js";
import type { Form8275FilingInfo } from "./8275/filingInfo.js";
import { resolve8275Info } from "./8275/resolveInfo.js";
import type { Form8886FilingInfo } from "./8886/filingInfo.js";
import { resolve8886Info } from "./8886/resolveInfo.js";

export type DisclosureFormsFilingInfo = Form8275FilingInfo &
  Form8275RFilingInfo &
  Form8886FilingInfo;

export const DISCLOSURE_FORMS_RESOLVERS: ReadonlyArray<(inputs: ResolverInputs) => BaseFilingInfo> =
  [resolve8275Info, resolve8275RInfo, resolve8886Info];
