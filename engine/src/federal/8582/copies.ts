/*
 * "Use a separate copy of Part IX for each activity for which you have losses
 * reported on two or more different forms or schedules"
 * (irs-8582-inst-2025::sec::part-ix-activities-with-losses-reported-on-two::b02).
 * Copy n prints the nth such activity of Part VII on page 3; a later copy
 * adds only that page. The count reads the facts, as rentalRows.ts does:
 * Schedule E line 21 is line21Amount.
 */

import { sum } from "../../money.js";
import { line21Amount } from "../schedule-e/lines.js";
import { overallOf, passiveActivities, type ActivitiesInfo } from "./activities.js";
import { allocateAllLosses } from "./allocation.js";

/* Page 3 (0-based 2) holds Part IX. */
export const PART_9_PAGES: readonly number[] = [2];

/* One copy for each Part IX activity, at least one. */
export function form8582CopyCount(info: ActivitiesInfo | undefined): number {
  if (info === undefined || info.passiveK1Activities?.gap) return 1;
  const activities = passiveActivities(info, (column) => {
    const property = info.rentalProperties?.find((entry) => entry.column === column);
    return property && line21Amount(property.value);
  });
  if (!activities) return 1;
  // Part II needs line 6, a gap with a Form 4797 amount (magiGap.ts): Part IX is that gap on one copy.
  if (sum(...activities.part4.map(overallOf)) < 0) return 1;
  const line3 = sum(...[...activities.part4, ...activities.part5].map(overallOf));
  const part9 = allocateAllLosses(activities, line3, 0)?.part9 ?? [];
  return part9.length > 1 ? part9.length : 1;
}
