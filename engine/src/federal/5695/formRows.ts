/* The items of Part II that each line takes, and the yes/no boxes. Each line group takes the most expensive items first, as the form asks. */

import type { FormSpec } from "../../defineForm.js";
import type { EnergyItemKind } from "../../facts/index.js";
import type { LimitInfo } from "./limits.js";
import { costOf, itemsOf, partIIWaits, sectionAQualifies, sectionBQualifies } from "./partII.js";
import type { Form5695 } from "./types.js";

export type Info = LimitInfo;
export type Bindings = FormSpec<Form5695, Info>["bindings"];
type Items = (info: Info) => ReturnType<typeof itemsOf>;

/* Every amount line is blank while Part II waits for an answer (partIIWaits). */
export const sectionAItems = (info: Info, kind: EnergyItemKind) =>
  sectionAQualifies(info) && !partIIWaits(info) ? itemsOf(info, kind) : [];
export const sectionBItems = (info: Info, kind: EnergyItemKind) =>
  sectionBQualifies(info) && !partIIWaits(info) ? itemsOf(info, kind) : [];

/*
 * Line 26a, the stated answer, for a recorded audit: "a home energy audit must
 * have included an inspection of your main home located in the United States
 * and a written report prepared by a Qualified Home Energy Auditor or under the
 * supervision of a Qualified Home Energy Auditor. If you check the 'No' box,
 * you can't claim the home energy audit credit" (irs-5695-inst-2025::sec::line-26a::b01).
 * Blank while it waits.
 */
export function line26aAnswer(info: Info): boolean | undefined {
  if (info.homeEnergyMainHomeInUs === false || info.homeEnergyAuditQualifies === false) {
    return false;
  }
  return info.homeEnergyMainHomeInUs === true && info.homeEnergyAuditQualifies === true
    ? true
    : undefined;
}

/*
 * The audit asks line 26a alone: "If you checked the 'No' box for line 21a or
 * 21b ... Skip lines 22 through 25 and line 29. Go to line 26."
 */
export const auditItems = (info: Info) =>
  line26aAnswer(info) === true && !partIIWaits(info) ? itemsOf(info, "home_energy_audit") : [];

export const yesBox =
  (show: (i: Info) => boolean, answerOf: (i: Info) => boolean | undefined) => (i: Info) =>
    show(i) ? answerOf(i) : undefined;
export const noBox =
  (show: (i: Info) => boolean, answerOf: (i: Info) => boolean | undefined) => (i: Info) => {
    const answer = show(i) ? answerOf(i) : undefined;
    return answer === undefined ? undefined : !answer;
  };

export const nth = (items: Items, index: number) => ({
  qmid: (_: unknown, info: Info) => items(info)[index]?.qmid,
  cost: (_: unknown, info: Info) => costOf(items(info).slice(index, index + 1)),
});

/*
 * Boxes 5 to 17 after a QMID's first four are shaded on the 2025 form: "you
 * must include the four-character alphanumeric unique qualified manufacturer
 * identification number (QMID) for each item" (irs-5695-inst-2025::sec::what-s-new::b01).
 * They stay blank.
 */
export const shadedQmidBoxes = (): undefined => undefined;
