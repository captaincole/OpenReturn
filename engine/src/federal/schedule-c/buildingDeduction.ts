/*
 * Schedule C line 27a: the energy efficient commercial buildings deduction
 * comes only from Form 7205 (facts/kinds/activitiesOnReturn.ts places it).
 */

/*
 * A Schedule C line 27a amount stated with no building fact: the taxpayer "must
 * file Form 7205 to claim the deduction" (irs-7205-inst-2025::sec::who-must-file::b01;
 * irs-1040sc-inst-2025::sec::line-27a::b01: "Attach Form 7205"), and Form 7205
 * figures it from the building facts, which also lower the property's basis.
 */
export function statedWithoutForm7205(activity: {
  key: string;
  value: { expenses?: unknown };
}): string | undefined {
  const stated = (activity.value.expenses as { energyEfficientBuildings?: number } | undefined)
    ?.energyEfficientBuildings;
  return stated !== undefined && stated > 0
    ? `${activity.key} states a line 27a amount, and no building fact gives the Form 7205 that claims it: the taxpayer "must file Form 7205 to claim the deduction" (irs-7205-inst-2025::sec::who-must-file::b01), and the deduction lowers the property's basis. Record the building (energy_efficient_building) instead of the amount.`
    : undefined;
}
