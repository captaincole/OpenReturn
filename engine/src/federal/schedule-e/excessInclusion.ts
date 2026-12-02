/*
 * Line 38 column (c), the excess inclusion of a REMIC residual interest, as a
 * floor on two other lines. "This is the smallest amount you are allowed to
 * report as your taxable income (Form 1040 ... line 15). It is also the smallest
 * amount you are allowed to report as your alternative minimum taxable income
 * (AMTI) on Form 6251, line 4" (irs-1040se-inst-2025::sec::part-iv-2::b01). With
 * more than one REMIC, column (c) is the total of every Schedule Q line 2c.
 * Form 1040 (line 15) and Form 6251 (line 4) import this module: it imports only types.
 */

import type { BaseFilingInfo } from "../../baseFilingInfo.js";
import type { RemicResidualInterestFact } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";

export interface ExcessInclusionInfo extends BaseFilingInfo {
  remicResidualInterests?: RemicResidualInterestFact[];
}

/* The REMICs whose Part IV is on the return: Schedule E files. */
export function remicsOnScheduleE(info: ExcessInclusionInfo): RemicResidualInterestFact[] {
  if (info.mustFile?.["schedule-e"]?.value !== true) return [];
  return info.remicResidualInterests ?? [];
}

/*
 * The floor: the total of column (c), each REMIC's amount rounded as its row
 * prints. Undefined with no REMIC; "waits" while an excess inclusion is unstated.
 */
export function excessInclusionFloor(info: ExcessInclusionInfo): number | "waits" | undefined {
  const remics = remicsOnScheduleE(info);
  if (remics.length === 0) return undefined;
  if (remics.some((remic) => remic.missing.includes("excessInclusion"))) return "waits";
  return sum(...remics.map((remic) => roundDollars(remic.value.excessInclusion ?? 0)));
}
