/*
 * The schedules of Form 8995-A that came after filingInfo.ts reached its line
 * limit: Schedule A (specified service trades or businesses), Schedule B
 * (aggregation) and Schedule D (patrons of cooperatives). Schedule C (loss
 * netting) and Form 8995-A itself are in filingInfo.ts. They are joined here,
 * and laterForms.ts takes them as one.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form8995AScheduleAFilingInfo } from "./8995-a-schedule-a/filingInfo.js";
import { resolve8995AScheduleAInfo } from "./8995-a-schedule-a/resolveInfo.js";
import type { Form8995AScheduleBFilingInfo } from "./8995-a-schedule-b/filingInfo.js";
import { resolve8995AScheduleBInfo } from "./8995-a-schedule-b/resolveInfo.js";
import type { Form8995AScheduleDFilingInfo } from "./8995-a-schedule-d/filingInfo.js";
import { resolve8995AScheduleDInfo } from "./8995-a-schedule-d/resolveInfo.js";

export type QbiSchedulesFilingInfo = Form8995AScheduleAFilingInfo &
  Form8995AScheduleBFilingInfo &
  Form8995AScheduleDFilingInfo;

export const QBI_SCHEDULES_RESOLVERS: ReadonlyArray<(inputs: ResolverInputs) => BaseFilingInfo> = [
  resolve8995AScheduleAInfo,
  resolve8995AScheduleBInfo,
  resolve8995AScheduleDInfo,
];
