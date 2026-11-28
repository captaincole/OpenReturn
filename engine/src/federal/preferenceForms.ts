/*
 * The preference forms: the forms that ask the IRS to write to a person in
 * another way, with no tax effect. Schedule LEP (a change in language
 * preference). federal/laterForms.ts joins this group with the others. A new
 * preference form adds its type and resolver here, not to filingInfo.ts.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { ScheduleLepFilingInfo } from "./schedule-lep/filingInfo.js";
import { resolveScheduleLepInfo } from "./schedule-lep/resolveInfo.js";

export type PreferenceFormsFilingInfo = ScheduleLepFilingInfo;

export const PREFERENCE_FORMS_RESOLVERS: ReadonlyArray<(inputs: ResolverInputs) => BaseFilingInfo> =
  [resolveScheduleLepInfo];
