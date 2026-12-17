/*
 * Whether the health savings forms put a tax on Schedule 2: Form 8853 lines 9b
 * and 13b (lines 17e and 17f) and Form 8889 lines 17b and 21 (lines 17c and
 * 17d). One feeder for the Schedule 2 resolver (schedule-2/resolveInfo.ts): true
 * when either form does, undefined while either waits and neither does, else
 * false, the rule the resolver applies to its list of feeders.
 */

import type { ResolverInputs } from "../../resolverInputs.js";
import { resolve8853Info } from "../8853/resolveInfo.js";
import { SCHEDULE_2_LINES, form8853Reaches } from "../8853/results.js";
import { resolve8889Info } from "./resolveInfo.js";
import { form8889ReachesSchedule2 } from "./results.js";

export function healthAccountsReachSchedule2(inputs: ResolverInputs): boolean | undefined {
  const feeders = [
    form8853Reaches(resolve8853Info(inputs), SCHEDULE_2_LINES),
    form8889ReachesSchedule2(resolve8889Info(inputs)),
  ];
  if (feeders.some((value) => value === true)) return true;
  return feeders.some((value) => value === undefined) ? undefined : false;
}
