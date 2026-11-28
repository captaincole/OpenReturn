/*
 * The forms of a taxpayer who asks the IRS to write in another way: Form 9000
 * (Alternative Media Preference). federal/laterForms.ts joins this group with
 * the others. A new preference form adds its type and resolver here, not to
 * filingInfo.ts.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form9000FilingInfo } from "./9000/filingInfo.js";
import { resolve9000Info } from "./9000/resolveInfo.js";

export type PreferenceFormsFilingInfo = Form9000FilingInfo;

export const PREFERENCE_FORMS_RESOLVERS: ReadonlyArray<(inputs: ResolverInputs) => BaseFilingInfo> =
  [resolve9000Info];
