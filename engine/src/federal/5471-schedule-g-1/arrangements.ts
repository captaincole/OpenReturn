/*
 * One Schedule G-1 for each cost sharing arrangement of each foreign
 * corporation that asks for one. Form 5471, Schedule G, question 7: "If the
 * answer to question 7 is 'Yes,' complete a separate Schedule G-1 for each
 * cost sharing arrangement in which the foreign corporation was a participant
 * during the tax year" (irs-5471-face-2025::sec::face-part-ii::b08). The chart
 * (irs-5471-inst-2025::sec::schedule-a::b01, page 8) asks it of Categories 1c,
 * 3, 4, 5a and 5c: the same categories as Schedule G, so a copy whose
 * categories complete Schedule G is the copy that can need it.
 */

import {
  getCostSharingFacts,
  makeCostSharingFactKey,
  type CostSharingArrangement,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { form5471Totals, type Form5471Copy } from "../5471/corporations.js";
import { missingAnswers } from "./lines.js";

/* Form 5471's own explicit decision: a Schedule G-1 is attached to its Form 5471. */
const FORM_5471_DECISION = "decisions.scope.must_file_5471";

export interface ScheduleG1Copy {
  /* The Form 5471 this schedule is attached to: its header comes from there. */
  corporation: Form5471Copy;
  /* foreign_corporation.<slug>.schedule_g_1 */
  factKey: string;
  /* Undefined while the arrangement's answers are not stated: the lines stay blank. */
  arrangement?: CostSharingArrangement;
}

export interface ScheduleG1Totals {
  /* One printed Schedule G-1 each, corporation by corporation, arrangement by arrangement. */
  copies: ScheduleG1Copy[];
  /* The part facts that are missing or incomplete for a corporation that needs the schedule. */
  waiting: string[];
}

/*
 * Question 7 answered "Yes" asks for the schedule. With Schedule G not stated
 * yet, a stated part fact says the corporation has arrangements; Form 5471
 * waits for its Schedule G answer meanwhile.
 */
function needsScheduleG1(copy: Form5471Copy, hasPartFact: boolean): boolean {
  if (!copy.required.scheduleG) return false;
  const answer = copy.fact.otherInformation?.costSharingArrangement;
  return answer === undefined ? hasPartFact : answer === true;
}

/* The copies of one corporation: one per arrangement, or one blank copy while none is stated. */
function copiesOf(
  corporation: Form5471Copy,
  arrangements: readonly CostSharingArrangement[],
): ScheduleG1Copy[] {
  const factKey = makeCostSharingFactKey(corporation.slug);
  if (arrangements.length === 0) return [{ corporation, factKey }];
  return arrangements.map((arrangement) => ({ corporation, factKey, arrangement }));
}

/* Every Schedule G-1 from the facts; undefined when no Form 5471 asks for one. */
export function scheduleG1Totals(inputs: ResolverInputs): ScheduleG1Totals | undefined {
  if (inputs.decisionByKey.get(FORM_5471_DECISION) === false) return undefined;
  const corporations = form5471Totals(inputs)?.copies ?? [];
  const partFacts = getCostSharingFacts(inputs.facts);
  const copies: ScheduleG1Copy[] = [];
  const waiting: string[] = [];
  for (const corporation of corporations) {
    const part = partFacts.find((fact) => fact.slug === corporation.slug);
    if (!needsScheduleG1(corporation, part !== undefined)) continue;
    const arrangements = part?.value.arrangements ?? [];
    const own = copiesOf(corporation, arrangements);
    copies.push(...own);
    const incomplete = arrangements.some((each) => missingAnswers(each).length > 0);
    if (arrangements.length === 0 || incomplete) waiting.push(own[0]!.factKey);
  }
  return copies.length === 0 ? undefined : { copies, waiting };
}
