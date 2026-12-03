/*
 * The most a farm rental can add to AGI (Schedule E line 40, then Schedule 1
 * line 5), for the filing tests that read income before evaluation (Form 8960's
 * Who Must File, Form 8995 or 8995-A): line 7 less line 31 when both are
 * known, at least 0, else every stated income amount above 0 (no expense).
 * The passive and at-risk limits only lower it.
 */

import type { FarmRentalFactValue } from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import { grossIncomeFromFarming, isGap, partI, partII } from "./lines.js";

function statedIncome(farm: FarmRentalFactValue): number {
  return sum(
    farm.productionIncome,
    farm.cooperativeDistributions,
    farm.agriculturalProgramPayments,
    farm.cccLoansReportedUnderElection,
    farm.cccLoansForfeited,
    farm.cropInsuranceReceived,
    farm.cropInsuranceDeferredFrom2024,
    atLeast(0, farm.otherIncome),
  );
}

export function farmRentalIncomeUpperBound(farm: FarmRentalFactValue): number {
  const lines = partI(farm);
  if (isGap(lines) || lines.line7 === undefined) return statedIncome(farm);
  const grossIncome = grossIncomeFromFarming(lines.line7, farm.breedingLivestockGains);
  const expenses = partII(farm, grossIncome, undefined);
  const line31 = isGap(expenses) || isGap(expenses.line31) ? undefined : expenses.line31;
  return atLeast(0, lines.line7 - (line31 ?? 0));
}
