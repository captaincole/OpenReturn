/*
 * The federal forms that have a catalog and no rules yet. Each has a FilingInfo
 * type with no slots and a resolver that reads only its must-file decision,
 * so they are joined here and filingInfo.ts takes them as one.
 */

import type { BaseFilingInfo } from "../filingInfo.js";
import type { ResolverInputs } from "../resolverInputs.js";
import type { Form1065ScheduleDFilingInfo } from "./1065-schedule-d/filingInfo.js";
import { resolve1065ScheduleDInfo } from "./1065-schedule-d/resolveInfo.js";
import type { Form1116ScheduleBFilingInfo } from "./1116-schedule-b/filingInfo.js";
import { resolve1116ScheduleBInfo } from "./1116-schedule-b/resolveInfo.js";
import type { Form1116ScheduleCFilingInfo } from "./1116-schedule-c/filingInfo.js";
import { resolve1116ScheduleCInfo } from "./1116-schedule-c/resolveInfo.js";
import type { Form2120FilingInfo } from "./2120/filingInfo.js";
import { resolve2120Info } from "./2120/resolveInfo.js";
import type { Form3115FilingInfo } from "./3115/filingInfo.js";
import { resolve3115Info } from "./3115/resolveInfo.js";
import type { Form4547FilingInfo } from "./4547/filingInfo.js";
import { resolve4547Info } from "./4547/resolveInfo.js";
import type { Form5074FilingInfo } from "./5074/filingInfo.js";
import { resolve5074Info } from "./5074/resolveInfo.js";
import type { Form5471FilingInfo } from "./5471/filingInfo.js";
import { resolve5471Info } from "./5471/resolveInfo.js";
import type { Form7204FilingInfo } from "./7204/filingInfo.js";
import { resolve7204Info } from "./7204/resolveInfo.js";
import type { Form7205FilingInfo } from "./7205/filingInfo.js";
import { resolve7205Info } from "./7205/resolveInfo.js";
import type { Form7217FilingInfo } from "./7217/filingInfo.js";
import { resolve7217Info } from "./7217/resolveInfo.js";
import type { Form8082FilingInfo } from "./8082/filingInfo.js";
import { resolve8082Info } from "./8082/resolveInfo.js";
import type { Form8594FilingInfo } from "./8594/filingInfo.js";
import { resolve8594Info } from "./8594/resolveInfo.js";
import type { Form8689FilingInfo } from "./8689/filingInfo.js";
import { resolve8689Info } from "./8689/resolveInfo.js";
import type { Form8825FilingInfo } from "./8825/filingInfo.js";
import { resolve8825Info } from "./8825/resolveInfo.js";
import type { Form8838PFilingInfo } from "./8838-p/filingInfo.js";
import { resolve8838PInfo } from "./8838-p/resolveInfo.js";
import type { Form8838FilingInfo } from "./8838/filingInfo.js";
import { resolve8838Info } from "./8838/resolveInfo.js";
import type { Form8840FilingInfo } from "./8840/filingInfo.js";
import { resolve8840Info } from "./8840/resolveInfo.js";
import type { Form8843FilingInfo } from "./8843/filingInfo.js";
import { resolve8843Info } from "./8843/resolveInfo.js";
import type { Form8854FilingInfo } from "./8854/filingInfo.js";
import { resolve8854Info } from "./8854/resolveInfo.js";
import type { Form8866FilingInfo } from "./8866/filingInfo.js";
import { resolve8866Info } from "./8866/resolveInfo.js";
import type { Form8867FilingInfo } from "./8867/filingInfo.js";
import { resolve8867Info } from "./8867/resolveInfo.js";
import type { Form8873FilingInfo } from "./8873/filingInfo.js";
import { resolve8873Info } from "./8873/resolveInfo.js";
import type { Form8883FilingInfo } from "./8883/filingInfo.js";
import { resolve8883Info } from "./8883/resolveInfo.js";
import type { Form8925FilingInfo } from "./8925/filingInfo.js";
import { resolve8925Info } from "./8925/resolveInfo.js";
import type { Form8978ScheduleAFilingInfo } from "./8978-schedule-a/filingInfo.js";
import { resolve8978ScheduleAInfo } from "./8978-schedule-a/resolveInfo.js";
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
import type { Form970FilingInfo } from "./970/filingInfo.js";
import { resolve970Info } from "./970/resolveInfo.js";
import type { FormTTimberFilingInfo } from "./t-timber/filingInfo.js";
import { resolveTTimberInfo } from "./t-timber/resolveInfo.js";
export type FederalFormsWithNoRulesFilingInfo = Form5471FilingInfo &
  Form8992FilingInfo &
  Form1116ScheduleBFilingInfo &
  Form1116ScheduleCFilingInfo &
  Form2120FilingInfo &
  Form4547FilingInfo &
  Form7205FilingInfo &
  Form7217FilingInfo &
  Form8082FilingInfo &
  Form8594FilingInfo &
  Form8867FilingInfo &
  Form8990FilingInfo &
  Form8995AScheduleAFilingInfo &
  Form8995AScheduleBFilingInfo &
  Form8995AScheduleDFilingInfo &
  Form8997FilingInfo &
  Form1065ScheduleDFilingInfo &
  Form3115FilingInfo &
  Form5074FilingInfo &
  Form7204FilingInfo &
  Form8689FilingInfo &
  Form8825FilingInfo &
  Form8838FilingInfo &
  Form8838PFilingInfo &
  Form8840FilingInfo &
  Form8843FilingInfo &
  Form8854FilingInfo &
  Form8866FilingInfo &
  Form8873FilingInfo &
  Form8883FilingInfo &
  Form8925FilingInfo &
  Form8978ScheduleAFilingInfo &
  Form970FilingInfo &
  FormTTimberFilingInfo;

export const FEDERAL_FORMS_WITH_NO_RULES_RESOLVERS: ReadonlyArray<
  (inputs: ResolverInputs) => BaseFilingInfo
> = [
  resolve5471Info,
  resolve8992Info,
  resolve1116ScheduleBInfo,
  resolve1116ScheduleCInfo,
  resolve2120Info,
  resolve4547Info,
  resolve7205Info,
  resolve7217Info,
  resolve8082Info,
  resolve8594Info,
  resolve8867Info,
  resolve8990Info,
  resolve8995AScheduleAInfo,
  resolve8995AScheduleBInfo,
  resolve8995AScheduleDInfo,
  resolve8997Info,
  resolve1065ScheduleDInfo,
  resolve3115Info,
  resolve5074Info,
  resolve7204Info,
  resolve8689Info,
  resolve8825Info,
  resolve8838Info,
  resolve8838PInfo,
  resolve8840Info,
  resolve8843Info,
  resolve8854Info,
  resolve8866Info,
  resolve8873Info,
  resolve8883Info,
  resolve8925Info,
  resolve8978ScheduleAInfo,
  resolve970Info,
  resolveTTimberInfo,
];
