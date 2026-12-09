/*
 * The gaps that cover Form 8582's amounts: a K-1 that is or may be passive and
 * is not on the form, a passive rental's Form 4797 amounts that are not known,
 * a part with more rows than it prints (activities.ts), line 6 (magiGap.ts),
 * and Part VII past five rows (allocation.ts). The form's own fields and Form
 * 4797's allowed losses (4797/passiveLimit.ts) read the same gaps.
 */

import { unsupported, type Unsupported } from "../../types.js";
import { line21OfProperty } from "../schedule-e/lines.js";
import { form4797GapOf, rowsOverflowGap, type ActivitiesInfo } from "./activities.js";
import { part7OverflowGap, type FieldReader } from "./allocation.js";
import { magiWithK1Gap, type MagiGapInfo } from "./magiGap.js";

/* Which gaps a field can carry: line 6 and the fields that read it, and Parts VI to IX. */
export interface GapReach {
  readsLine6: boolean;
  allocates: boolean;
}

export function form8582GapOf(
  read: FieldReader,
  info: ActivitiesInfo & MagiGapInfo,
  reach: GapReach,
): Unsupported | undefined {
  const gap =
    info.passiveK1Activities?.gap ??
    form4797GapOf(info) ??
    rowsOverflowGap(info, (_, property) => line21OfProperty(read, property));
  if (gap) return unsupported(gap);
  const magiGap = reach.readsLine6 ? magiWithK1Gap(read, info) : undefined;
  if (magiGap) return magiGap;
  const part7Gap = reach.allocates ? part7OverflowGap(read, info) : undefined;
  return part7Gap ? unsupported(part7Gap) : undefined;
}
