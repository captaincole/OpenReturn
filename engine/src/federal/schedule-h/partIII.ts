/*
 * Schedule H Part II as a whole (which section applies) and Part III, the total.
 * Block ids are in irs-1040sh-inst-2025.
 */

import type { ScheduleHFilingInfo } from "./filingInfo.js";
import { futaApplies, lineC } from "./lines.js";
import {
  line10,
  line11,
  sectionA,
  sectionB,
  sectionOf,
  type Section,
  type SectionA,
  type SectionB,
} from "./partII.js";

export interface PartII {
  line10?: boolean;
  line11?: boolean;
  line12?: boolean;
  section?: Section;
  /* Undefined while the section is not known, or an employee's FUTA wages wait. */
  sectionA?: SectionA;
  sectionB?: SectionB;
}

/* Part II, or undefined when the schedule stops before line 10 (line C No, line 9 No). */
export function partIIOf(info: ScheduleHFilingInfo): PartII | undefined {
  if (!futaApplies(info)) return undefined;
  const accounts = info.householdStateUnemployment ?? [];
  const employees = info.householdFutaEmployees ?? [];
  const answers = {
    // Waits while no account is recorded and no answer says none was paid (resolveInfo.ts).
    line10: info.householdStateAccountWait === true ? undefined : line10(accounts),
    line11: line11(accounts, info.householdStateContributionsPaidOnTime),
    line12: info.householdFutaWagesAllStateTaxable,
  };
  const section = sectionOf([answers.line10, answers.line11, answers.line12]);
  const waits = info.householdFutaWagesWait === true || info.householdStateAccountWait === true;
  if (waits) return { ...answers, section };
  return {
    ...answers,
    section,
    sectionA: section === "A" ? sectionA(accounts, employees) : undefined,
    sectionB: section === "B" ? sectionB(accounts, employees) : undefined,
  };
}

/* Line 16 (Section A) or line 24 (Section B): the FUTA tax line 26 adds. */
export function futaTax(part: PartII | undefined): number | undefined {
  if (part?.section === "A") return part.sectionA?.line16;
  if (part?.section === "B") return part.sectionB?.line24;
  return undefined;
}

/*
 * Line 25: "Enter the amount from line 8. If you checked the 'Yes' box on line C
 * of page 1, enter -0-" (form face); "If there is no entry on line 8, enter -0-"
 * (line-25::b01).
 */
export function line25(info: ScheduleHFilingInfo, line8: number | undefined): number | undefined {
  if (!futaApplies(info)) return undefined;
  return lineC(info) === true ? 0 : (line8 ?? 0);
}

/*
 * Line 26: "Add the amounts on lines 16 and 25. If you were required to complete
 * Section B of Part II, add the amounts on lines 24 and 25" (line-26::b01).
 */
export function line26(futa: number | undefined, line25Amount: number | undefined) {
  return futa === undefined || line25Amount === undefined ? undefined : futa + line25Amount;
}
