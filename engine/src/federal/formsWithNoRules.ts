/*
 * The federal forms that have a catalog and no rules yet. Each has a FilingInfo
 * type with no slots and a resolver that reads only its must-file decision,
 * so they are joined here and filingInfo.ts takes them as one.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form1116ScheduleBFilingInfo } from "./1116-schedule-b/filingInfo.js";
import { resolve1116ScheduleBInfo } from "./1116-schedule-b/resolveInfo.js";
import type { Form1116ScheduleCFilingInfo } from "./1116-schedule-c/filingInfo.js";
import { resolve1116ScheduleCInfo } from "./1116-schedule-c/resolveInfo.js";
import type { Form1310FilingInfo } from "./1310/filingInfo.js";
import { resolve1310Info } from "./1310/resolveInfo.js";
import type { Form2120FilingInfo } from "./2120/filingInfo.js";
import { resolve2120Info } from "./2120/resolveInfo.js";
import type { Form4547FilingInfo } from "./4547/filingInfo.js";
import { resolve4547Info } from "./4547/resolveInfo.js";
import type { Form5471FilingInfo } from "./5471/filingInfo.js";
import { resolve5471Info } from "./5471/resolveInfo.js";
import type { Form7205FilingInfo } from "./7205/filingInfo.js";
import { resolve7205Info } from "./7205/resolveInfo.js";
import type { Form7217FilingInfo } from "./7217/filingInfo.js";
import { resolve7217Info } from "./7217/resolveInfo.js";
import type { Form8082FilingInfo } from "./8082/filingInfo.js";
import { resolve8082Info } from "./8082/resolveInfo.js";
import type { Form8275RFilingInfo } from "./8275-r/filingInfo.js";
import { resolve8275RInfo } from "./8275-r/resolveInfo.js";
import type { Form8275FilingInfo } from "./8275/filingInfo.js";
import { resolve8275Info } from "./8275/resolveInfo.js";
import type { Form8594FilingInfo } from "./8594/filingInfo.js";
import { resolve8594Info } from "./8594/resolveInfo.js";
import type { Form8867FilingInfo } from "./8867/filingInfo.js";
import { resolve8867Info } from "./8867/resolveInfo.js";
import type { Form8886FilingInfo } from "./8886/filingInfo.js";
import { resolve8886Info } from "./8886/resolveInfo.js";
import type { Form8911ScheduleAFilingInfo } from "./8911-schedule-a/filingInfo.js";
import { resolve8911ScheduleAInfo } from "./8911-schedule-a/resolveInfo.js";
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
import type { Form8936ScheduleAFilingInfo } from "./8936-schedule-a/filingInfo.js";
import { resolve8936ScheduleAInfo } from "./8936-schedule-a/resolveInfo.js";
import type { Form8990FilingInfo } from "./8990/filingInfo.js";
import { resolve8990Info } from "./8990/resolveInfo.js";
import type { Form8992FilingInfo } from "./8992/filingInfo.js";
import { resolve8992Info } from "./8992/resolveInfo.js";
import type { Form8995AScheduleAFilingInfo } from "./8995-a-schedule-a/filingInfo.js";
import { resolve8995AScheduleAInfo } from "./8995-a-schedule-a/resolveInfo.js";
import type { Form8995AScheduleBFilingInfo } from "./8995-a-schedule-b/filingInfo.js";
import { resolve8995AScheduleBInfo } from "./8995-a-schedule-b/resolveInfo.js";
import type { Form8995AScheduleDFilingInfo } from "./8995-a-schedule-d/filingInfo.js";
import { resolve8995AScheduleDInfo } from "./8995-a-schedule-d/resolveInfo.js";
import type { Form8997FilingInfo } from "./8997/filingInfo.js";
import { resolve8997Info } from "./8997/resolveInfo.js";
import type { Form9000FilingInfo } from "./9000/filingInfo.js";
import { resolve9000Info } from "./9000/resolveInfo.js";
import type { ScheduleLepFilingInfo } from "./schedule-lep/filingInfo.js";
import { resolveScheduleLepInfo } from "./schedule-lep/resolveInfo.js";
export type FederalFormsWithNoRulesFilingInfo = Form5471FilingInfo &
  Form8933FilingInfo &
  Form8992FilingInfo &
  Form8911ScheduleAFilingInfo &
  Form8936ScheduleAFilingInfo &
  Form8933ScheduleAFilingInfo &
  Form8933ScheduleBFilingInfo &
  Form8933ScheduleCFilingInfo &
  Form8933ScheduleDFilingInfo &
  Form8933ScheduleEFilingInfo &
  Form8933ScheduleFFilingInfo &
  ScheduleLepFilingInfo &
  Form1116ScheduleBFilingInfo &
  Form1116ScheduleCFilingInfo &
  Form1310FilingInfo &
  Form2120FilingInfo &
  Form4547FilingInfo &
  Form7205FilingInfo &
  Form7217FilingInfo &
  Form8082FilingInfo &
  Form8275FilingInfo &
  Form8275RFilingInfo &
  Form8594FilingInfo &
  Form8867FilingInfo &
  Form8886FilingInfo &
  Form8990FilingInfo &
  Form8995AScheduleAFilingInfo &
  Form8995AScheduleBFilingInfo &
  Form8995AScheduleDFilingInfo &
  Form8997FilingInfo &
  Form9000FilingInfo;

export const FEDERAL_FORMS_WITH_NO_RULES_RESOLVERS: ReadonlyArray<
  (inputs: ResolverInputs) => BaseFilingInfo
> = [
  resolve5471Info,
  resolve8933Info,
  resolve8992Info,
  resolve8911ScheduleAInfo,
  resolve8936ScheduleAInfo,
  resolve8933ScheduleAInfo,
  resolve8933ScheduleBInfo,
  resolve8933ScheduleCInfo,
  resolve8933ScheduleDInfo,
  resolve8933ScheduleEInfo,
  resolve8933ScheduleFInfo,
  resolveScheduleLepInfo,
  resolve1116ScheduleBInfo,
  resolve1116ScheduleCInfo,
  resolve1310Info,
  resolve2120Info,
  resolve4547Info,
  resolve7205Info,
  resolve7217Info,
  resolve8082Info,
  resolve8275Info,
  resolve8275RInfo,
  resolve8594Info,
  resolve8867Info,
  resolve8886Info,
  resolve8990Info,
  resolve8995AScheduleAInfo,
  resolve8995AScheduleBInfo,
  resolve8995AScheduleDInfo,
  resolve8997Info,
  resolve9000Info,
];
