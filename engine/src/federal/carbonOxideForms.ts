/*
 * The carbon oxide sequestration forms: Form 8933, the section 45Q credit of
 * each capture facility the taxpayer owns, of the elections other taxpayers
 * made to the taxpayer and of the K-1s, which adds a source to Form 3800 Part
 * III line 1x; and its Schedules A to F, the certifications of the owners and
 * operators of disposal sites, EOR projects and utilization facilities, the
 * recapture and the election. They are joined here, in this order, and
 * creditForms.ts takes them as one.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form8933ScheduleAFilingInfo } from "./8933-schedule-a/filingInfo.js";
import { resolve8933ScheduleAInfo } from "./8933-schedule-a/resolveInfo.js";
import type { Form8933ScheduleBFilingInfo } from "./8933-schedule-b/filingInfo.js";
import { resolve8933ScheduleBInfo } from "./8933-schedule-b/resolveInfo.js";
import type { Form8933ScheduleCFilingInfo } from "./8933-schedule-c/filingInfo.js";
import { resolve8933ScheduleCInfo } from "./8933-schedule-c/resolveInfo.js";
import type { Form8933ScheduleDFilingInfo } from "./8933-schedule-d/filingInfo.js";
import { resolve8933ScheduleDInfo } from "./8933-schedule-d/resolveInfo.js";
import type { Form8933ScheduleEFilingInfo } from "./8933-schedule-e/filingInfo.js";
import { resolve8933ScheduleEInfo } from "./8933-schedule-e/resolveInfo.js";
import type { Form8933ScheduleFFilingInfo } from "./8933-schedule-f/filingInfo.js";
import { resolve8933ScheduleFInfo } from "./8933-schedule-f/resolveInfo.js";
import type { Form8933FilingInfo } from "./8933/filingInfo.js";
import { resolve8933Info } from "./8933/resolveInfo.js";

export type CarbonOxideFormsFilingInfo = Form8933FilingInfo &
  Form8933ScheduleAFilingInfo &
  Form8933ScheduleBFilingInfo &
  Form8933ScheduleCFilingInfo &
  Form8933ScheduleDFilingInfo &
  Form8933ScheduleEFilingInfo &
  Form8933ScheduleFFilingInfo;

export const CARBON_OXIDE_FORMS_RESOLVERS: ReadonlyArray<
  (inputs: ResolverInputs) => BaseFilingInfo
> = [
  resolve8933Info,
  resolve8933ScheduleAInfo,
  resolve8933ScheduleBInfo,
  resolve8933ScheduleCInfo,
  resolve8933ScheduleDInfo,
  resolve8933ScheduleEInfo,
  resolve8933ScheduleFInfo,
];
