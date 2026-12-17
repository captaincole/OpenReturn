/*
 * Who files Schedule D (540NR). Its own instructions: "all gains and losses
 * must be reported. Full-year nonresidents or part-year residents complete
 * Schedule D (540NR) ... in order to complete column E on Schedule CA (540NR)"
 * (ca-540nr-sched-d-inst-2025::sec::purpose::b01). So, unlike Schedule D (540)
 * ("only if there is a difference"), it files with Form 540NR whenever the
 * return has a capital gain or loss: federal Schedule D files, a Form 1099-DIV
 * box 2a amount goes straight to Form 1040 line 7a, or a California capital
 * loss carryover from 2024 is stated (line 6). QUESTIONS.md, question 1.
 * Gains are reported "as if they were full-year residents ... using
 * California amounts" (::purpose::b01), so a Schedule D-1 section 1231 gain
 * on the same facts as a resident's return also files it when it is not the
 * federal Form 4797 amount: a federal section 1231 loss can be a California
 * gain, which "Forms 540 and 540NR filers" enter on Schedule D line 1
 * (ca-540-sched-d1-face-2025::sec::face-part-i::b03), with no federal Schedule
 * D at all (law audit schedule-d-540nr-F2). The explicit decision still wins.
 */

import { CA_CAPITAL_LOSS_CARRYOVER_KEY, isDividendFactKey } from "../../../facts/index.js";
import { resolveScheduleDInfo } from "../../../federal/schedule-d/resolveInfo.js";
import type { MustFileResolution } from "../../../filingInfo.js";
import {
  num,
  resolveMustFile,
  sumInvestmentBox,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { asFullYearResident } from "../540nr/californiaForms.js";
import { files540NR } from "../540nr/mustFile.js";
import { resolveScheduleD1Info } from "../schedule-d-1/resolveInfo.js";
import { distributionsNotConverted } from "../schedule-d-ca/resolveInfo.js";

export const MUST_FILE_KEY = "decisions.scope.must_file_schedule_d_540nr";
const FORM_540NR_KEYS = ["decisions.scope.must_file_540nr", "decisions.scope.ca_residency"];

export function scheduleD540NRMustFile(inputs: ResolverInputs): MustFileResolution {
  const with540NR = files540NR(inputs);
  const scheduleD = resolveScheduleDInfo(inputs).mustFile?.["schedule-d"]?.value === true;
  /*
   * A dividend statement in a foreign currency that is not converted has no
   * dollar amounts, so its box 2a is unknown: the schedule files and line 3
   * is the rate's gap or waits (schedule-d-ca/resolveInfo.ts; law audit
   * schedule-d-540nr-F3).
   */
  const notConverted = distributionsNotConverted(inputs);
  const distributions =
    sumInvestmentBox(inputs, "box2a", isDividendFactKey) > 0 ||
    notConverted.gap !== undefined ||
    notConverted.waits;
  const carryover = (num(inputs, CA_CAPITAL_LOSS_CARRYOVER_KEY) ?? 0) > 0;
  const residentSection1231 = resolveScheduleD1Info(
    asFullYearResident(inputs),
  ).californiaSection1231Gain;
  // A gain that waits for line 8's answer is a California gain too (Schedule D-1 asks it on Form 540).
  const section1231Differs =
    residentSection1231?.differs === true || residentSection1231?.waits === true;
  return resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: Form 540NR files (${with540NR}) and the federal return has a capital gain or loss (Schedule D files: ${scheduleD}; capital gain distributions: ${distributions})`,
        value: with540NR && (scheduleD || distributions),
        triggeredByDecisionKeys: FORM_540NR_KEYS,
      },
      {
        rule: `fallback: Form 540NR files (${with540NR}) and a California capital loss carryover from 2024 is stated (${carryover})`,
        value: with540NR && carryover,
        triggeredByFactKeys: [CA_CAPITAL_LOSS_CARRYOVER_KEY],
        triggeredByDecisionKeys: FORM_540NR_KEYS,
      },
      {
        rule: `fallback: Form 540NR files (${with540NR}) and, figured as a resident's, the Schedule D-1 section 1231 gain differs from the federal Form 4797 gain (${section1231Differs})`,
        value: with540NR && section1231Differs,
        triggeredByDecisionKeys: FORM_540NR_KEYS,
      },
    ],
  });
}
