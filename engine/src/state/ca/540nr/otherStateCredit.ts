/*
 * Whether a Form 540NR return needs Schedule S, the other state tax credit.
 * The engine figures Schedule S for Form 540 only (californiaForms.ts), so a
 * return that needs it is a named gap on lines 58 to 63.
 *
 * Residents and nonresidents have different lists. "California nonresident
 * individuals ... that are residents of one of the following states or U.S.
 * possessions and paid a net income tax to that state or U.S. possession on
 * income that is also taxed by California may claim the other state tax
 * credit: Arizona (AZ), Guam (GU), Oregon (OR), and Virginia (VA). California
 * nonresidents who are residents of any state or U.S. possession not listed
 * may not claim this credit" (ca-540-sched-s-inst-2025::sec::d-california-nonresidents::b01;
 * R&TC 18002(a): "nonresidents shall be allowed a credit ... for net income
 * taxes imposed by and paid to the state of residence"). A part-year resident
 * follows the residents' rules for the part of the year as a resident and the
 * nonresidents' for the rest (::e-california-part-year-residents::b01), so
 * either list can need the schedule.
 */

import {
  CA_RESIDENCY,
  CA_RESIDENCY_DECISION_KEY,
  getOtherStateTaxFacts,
  type OtherStateTaxFact,
} from "../../../facts/index.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { resolveScheduleSInfo } from "../schedule-s/resolveInfo.js";

const SCHEDULE_S_KEY = "decisions.scope.must_file_schedule_s";

/* The states and U.S. possessions of the nonresidents' list (General Information D). */
export const NONRESIDENT_CREDIT_STATES: ReadonlySet<string> = new Set(["AZ", "GU", "OR", "VA"]);

/* A tax paid above 0, or one not stated yet (it is asked once the schedule files). */
const taxPaidOrAsked = (fact: OtherStateTaxFact) =>
  typeof fact.value.taxPaid !== "number" || fact.value.taxPaid > 0;

const inNonresidentList = (fact: OtherStateTaxFact) =>
  typeof fact.value?.state === "string" &&
  NONRESIDENT_CREDIT_STATES.has(fact.value.state.trim().toUpperCase());

/* A nonresident's credit: tax paid to a state of the nonresidents' list. */
const nonresidentCredit = (inputs: ResolverInputs) =>
  getOtherStateTaxFacts(inputs.facts).some(
    (fact) => inNonresidentList(fact) && taxPaidOrAsked(fact),
  );

/*
 * Schedule S's own decision decides. Without it, a nonresident needs the
 * schedule for a state of the nonresidents' list, a part-year resident for a
 * state of either list, and a return with no residency stated for either
 * (the residency is asked). `resident` is the return as a full-year
 * resident's, on which Schedule S's resolver applies the residents' list.
 */
export function scheduleSNeeded(inputs: ResolverInputs, resident: ResolverInputs): boolean {
  const explicit = inputs.decisionByKey.get(SCHEDULE_S_KEY);
  if (typeof explicit === "boolean") return explicit;
  const residency = inputs.decisionByKey.get(CA_RESIDENCY_DECISION_KEY);
  const residentsList =
    residency !== CA_RESIDENCY.nonresident &&
    resolveScheduleSInfo(resident).mustFile?.["schedule-s"]?.value === true;
  const nonresidentsList = residency !== CA_RESIDENCY.fullYear && nonresidentCredit(inputs);
  return residentsList || nonresidentsList;
}
