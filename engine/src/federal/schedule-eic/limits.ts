import {
  EIC_COMPLETED_JOINT_0,
  EIC_COMPLETED_JOINT_1,
  EIC_COMPLETED_JOINT_2,
  EIC_COMPLETED_JOINT_3,
  EIC_COMPLETED_OTHER_0,
  EIC_COMPLETED_OTHER_1,
  EIC_COMPLETED_OTHER_2,
  EIC_COMPLETED_OTHER_3,
  eicCompletedPhaseout2025,
} from "./core.js";

/*
 * irs-1040-inst-2025::sec::all-filers::b01 (Step 1, question 1): line 11b must
 * be under these amounts, by the number of children with valid SSNs who lived
 * with the taxpayer (0, 1, 2, 3 or more). Step 5 holds earned income to the
 * same amounts (irs-1040-inst-2025::sec::no-continue-7::b01).
 */
export const EIC_INCOME_LIMITS = {
  other: [
    EIC_COMPLETED_OTHER_0,
    EIC_COMPLETED_OTHER_1,
    EIC_COMPLETED_OTHER_2,
    EIC_COMPLETED_OTHER_3,
  ],
  joint: [
    EIC_COMPLETED_JOINT_0,
    EIC_COMPLETED_JOINT_1,
    EIC_COMPLETED_JOINT_2,
    EIC_COMPLETED_JOINT_3,
  ],
} as const;

export function eicIncomeLimit(children: number, joint: boolean): number {
  return eicCompletedPhaseout2025(children, joint);
}
