/*
 * The FTB 3805P tax that Form 540 line 63 adds: lines 4, 8, 10b and 11, each
 * "include this amount in the total on Form 540, line 63"
 * (ca-3805p-face-2025::sec::face-part-i::b01, ::face-part-ii::b01,
 * ::face-part-iii::b01). A receiving form's accessor reads a gap as blank, so
 * line 63 asks this function: a part the engine cannot figure is the gap, and a
 * part that waits makes the total wait (sumWhenAllKnown).
 */

import { sumWhenAllKnown, type PartAmount } from "../../../lineAmount.js";
import type { Form3805pFilingInfo } from "./filingInfo.js";
import { partITax } from "./partI.js";
import { partIIGap } from "./partII.js";
import { partIIITax } from "./partIII.js";

/* "none" when the form does not file. */
export function form3805pTax(info: Form3805pFilingInfo): PartAmount {
  if (info.mustFile?.["form-3805p"]?.value !== true) return "none";
  return sumWhenAllKnown(partITax(info), partIIGap(info) ?? 0, partIIITax(info));
}
