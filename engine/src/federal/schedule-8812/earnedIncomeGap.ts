/*
 * MANUAL EDIT: Schedule 8812 line 18a's gap check, for every form that needs
 * it: line 18a itself, Form 1040 line 32, and Form 8689, which must tell
 * "line 27 waits for an answer" from "line 27 is an engine gap". Lines are
 * read by full field id, so any form's accessor works.
 */

import type { FormAccessor } from "../../defineForm.js";
import { isUnsupported } from "../../lineAmount.js";
import { numberOrBlank, sum } from "../../money.js";
import type { EicLineSlot } from "../schedule-eic/eicAnswers.js";
import { MEDICAID_WAIVER_CHOICE_GAP } from "../schedule-eic/outcome.js";
import type { ScheduleSEFilingInfo } from "../schedule-se/filingInfo.js";
import type { Schedule8812EarnedIncomeParts } from "./earnedIncome.js";

type Lines = FormAccessor<object>;

export type Line18aGapInfo = EicLineSlot &
  Pick<ScheduleSEFilingInfo, "scheduleSEPeople"> & {
    schedule8812EarnedIncome?: Schedule8812EarnedIncomeParts;
  };

/*
 * A business, farm, statutory employee, or Schedule SE: the Earned Income
 * Chart sends the filer to the Earned Income Worksheet
 * (irs-1040s8-inst-2025::sec::earned-income-chart-line-18a::b01).
 * MANUAL EDIT: church employee income alone leaves Schedule SE line 3 blank,
 * but the Earned Income Worksheet still takes off Schedule 1 line 15
 * (::earned-income-worksheet::b04), so line 5a also routes to the worksheet.
 */
export function selfEmployedForLine18a(form: Lines, info: Line18aGapInfo): boolean {
  return (
    info.earnedIncomeCredit?.selfEmployed === true ||
    (info.schedule8812EarnedIncome?.statutoryEmployeeIncome ?? 0) > 0 ||
    numberOrBlank(form["schedule-c.0.line.31"]) !== undefined ||
    numberOrBlank(form["schedule-se.0.line.3"]) !== undefined ||
    numberOrBlank(form["schedule-se.0.line.5a"]) !== undefined
  );
}

/* Any Schedule SE gap that blocks Earned Income Worksheet lines 2d or 5. */
export function scheduleSEGapsForLine18a(info: Line18aGapInfo): string | undefined {
  for (const person of info.scheduleSEPeople ?? []) {
    const line15 = person.lines["1.line.15"];
    if (isUnsupported(line15)) return line15.reason;
    const line13 = person.lines["0.line.13"];
    if (isUnsupported(line13)) return line13.reason;
  }
  return undefined;
}

/* Line 18a's gap once Part II-A is open (line 16b more than zero); undefined otherwise. */
export function schedule8812Line18aGap(form: Lines, info: Line18aGapInfo): string | undefined {
  if (sum(form["schedule-8812.1.line.16b_qualifying_children_times_1700"]) <= 0) return undefined;
  if (info.schedule8812EarnedIncome?.gap !== undefined) return info.schedule8812EarnedIncome.gap;
  if (selfEmployedForLine18a(form, info)) {
    const seGap = scheduleSEGapsForLine18a(info);
    if (seGap !== undefined) return seGap;
  }
  if (sum(form["schedule-1.0.line.8s"]) > 0) return MEDICAID_WAIVER_CHOICE_GAP;
  return undefined;
}
