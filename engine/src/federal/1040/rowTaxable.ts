import { hasDistributionCode, type RetirementDistributionFactValue } from "../../facts/index.js";

/*
 * Code Q is not taxable. Codes J and T take the taxable part from Form 8606
 * Part III (rothTaxable in resolveInfo.ts), so box 2a is not used here.
 *
 * Code Y: "New code Y for box 7. We added a new code "Y" to the list of codes
 * for box 7 to identify a qualified charitable distribution (QCD)"
 * (irs-1099r-inst-2025::sec::what-s-new::b01), "use code Y with: Code 7 ...,
 * Code 4 ..." (::box-7-distribution-code-s::b05, ::b06). The row keeps the
 * taxable amount of its other code; Form 1040 takes the stated QCD off line 4b
 * (Exception 3, federal/1040/incomeAnswers.ts) and asks for it when a row
 * shows code Y (answers.ts).
 */
export function rowTaxable(distribution: RetirementDistributionFactValue): number | undefined {
  if (distribution.box7.includes("Q")) return 0;
  if (hasDistributionCode(distribution, ["J", "T"])) return undefined;
  if (distribution.box2a === undefined && distribution.box2b?.taxableAmountNotDetermined === true)
    return undefined;
  return distribution.box2a ?? distribution.box1;
}
