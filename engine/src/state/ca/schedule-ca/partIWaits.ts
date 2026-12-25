/*
 * Part I line 10 (columns B and C) and line 27 add lines that can wait for an
 * answer. A line that waits is blank, and a blank reads as nothing, so a sum
 * of the other lines would print as if the waiting line had no amount. These
 * are the answers Part I's lines wait on; while one waits, the totals are
 * blank too (as sumWhenAllKnown leaves a sum blank while a part waits).
 */

import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import { treatyAnswerMissing } from "./treatyAnswers.js";

const waitsFor = (answer: unknown) =>
  typeof answer === "object" && answer !== null && "waits" in answer;

/* Lines 3, 5 and 6: depreciation, a K-1's adjustment, a California credit that lowers a deduction. */
function activityWaits(info: ScheduleCaFilingInfo): boolean {
  return (
    info.businessDepreciationAdjustment?.waits === true ||
    info.rentalDepreciationAdjustment?.waits === true ||
    info.farmDepreciationAdjustment?.waits === true ||
    info.caK1ScheduleEAdjustment === "waits" ||
    waitsFor(info.caResearchCreditReduction) ||
    waitsFor(info.caDisabledAccessCredit)
  );
}

/*
 * Lines 1h, 2, 7a, 8z and line 14: FTB 3913, the 1099-INT rates, Schedule D
 * (540), FTB 3803, a treaty exemption's California answer (treatyAnswers.ts).
 * Lines 2 and 3: the HSA earnings (hsaEarnings.ts), and line 2's tax-exempt
 * interest (statedAdjustments.ts).
 */
function incomeWaits(info: ScheduleCaFilingInfo): boolean {
  const scheduleD = info.mustFile?.["schedule-d-ca"]?.value === true;
  const figures = info.scheduleDCaFigures;
  return (
    info.caTreasuryInterest === "waits" ||
    info.caHsaEarnings === "waits" ||
    info.caExemptInterestWaits === true ||
    treatyAnswerMissing(info.otherIncomeItems) ||
    info.childIncomeLine8z?.kind === "waits" ||
    (info.mustFile?.["form-3913"]?.value === true && info.caMovingWaits === true) ||
    (scheduleD &&
      figures !== undefined &&
      figures.gap === undefined &&
      figures.line11 === undefined)
  );
}

/*
 * Lines 8p and 8z: FTB 3461 files and waits for an answer (its line 14b
 * carryover, line 17's prior adjustments, lines 3 and 8 in California
 * amounts, the federal sorting of the K-1 items), so line 8p column C and the
 * carryover on line 8z are not known yet (schedule-ca-F25).
 */
function excessBusinessLossWaits(info: ScheduleCaFilingInfo): boolean {
  const figures = info.form3461;
  if (info.mustFile?.["form-3461"]?.value !== true || figures === undefined) return false;
  if (figures.gap !== undefined) return false;
  const carryover = figures.carryover;
  return (
    carryover === undefined ||
    (carryover > 0 && figures.priorAdjustments === undefined) ||
    figures.businessCapitalGain === undefined ||
    figures.otherBusinessIncome === undefined ||
    figures.federal.k1Nonbusiness === undefined
  );
}

export function partIWaits(info: ScheduleCaFilingInfo): boolean {
  return activityWaits(info) || incomeWaits(info) || excessBusinessLossWaits(info);
}
