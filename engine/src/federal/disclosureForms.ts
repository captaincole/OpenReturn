/*
 * The disclosure forms: statements that disclose a position on the return so
 * that a penalty does not apply. Form 8275-R discloses a position contrary to
 * a Treasury regulation. federal/laterForms.ts joins this group with the
 * others. A new disclosure form adds its type and resolver here, not to
 * filingInfo.ts.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form8275RFilingInfo } from "./8275-r/filingInfo.js";
import { resolve8275RInfo } from "./8275-r/resolveInfo.js";

export type DisclosureFormsFilingInfo = Form8275RFilingInfo;

export const DISCLOSURE_FORMS_RESOLVERS: ReadonlyArray<(inputs: ResolverInputs) => BaseFilingInfo> =
  [resolve8275RInfo];
