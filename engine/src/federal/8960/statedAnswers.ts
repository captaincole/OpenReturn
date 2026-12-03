/*
 * The Form 8960 answers the resolver reads from facts for lines 3, 5c, 7, 9c,
 * 13 and the election boxes, and the ones Form 8960 asks for while it files.
 */

import {
  NET_INVESTMENT_INCOME_KEYS as KEYS,
  hasDistributionCode,
  isNonresidentSpouseElection,
  isRetirementDistributionFactKey,
  type RetirementDistributionFactValue,
} from "../../facts/index.js";
import {
  factsInCategory,
  filingStatusOf,
  missingInputs,
  num,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { rowTaxable } from "../1040/rowTaxable.js";
import { form8621Totals } from "../8621/totals.js";
import { k1ItemsWithRoute } from "../passThrough/receipts.js";
import type { Form8960FilingInfo } from "./filingInfo.js";
import { NIIT_THRESHOLDS } from "./lines.js";
import { qefDistributesEarlierEarnings } from "./pficMagi.js";

type StatedAnswers = Pick<
  Form8960FilingInfo,
  | "nonqualifiedAnnuities"
  | "partnershipDispositionAdjustment"
  | "nuaGain"
  | "otherModifications"
  | "trustMagiAdjustment"
  | "qefEarlierInclusionDistributions"
  | "allowedMiscInvestmentExpenses"
  | "cfcSection1411gElection"
  | "nonresidentSpouseElection"
  | "jointElectionAppliedForNiit"
>;

const yesNo = (inputs: ResolverInputs, key: string): boolean | undefined => {
  const value = inputs.factByKey.get(key);
  return typeof value === "boolean" ? value : undefined;
};

/* The Forms 1099-R on the return. */
const distributions = (inputs: ResolverInputs): RetirementDistributionFactValue[] =>
  factsInCategory(inputs, "retirement")
    .filter((row) => isRetirementDistributionFactKey(row.key))
    .map((row) => row.value as RetirementDistributionFactValue);

/* Line 5b: a Form 1099-R with NUA in box 6 (employer securities distributed this year). */
const hasNetUnrealizedAppreciation = (inputs: ResolverInputs): boolean =>
  distributions(inputs).some((distribution) => (distribution.box6 ?? 0) > 0);

/* Line 3: each code D 1099-R's taxable amount (rowTaxable: box 2a, else box 1), or "undetermined" (box 2b). */
function nonqualifiedAnnuities(inputs: ResolverInputs): number[] | "undetermined" | undefined {
  const codeD = distributions(inputs).filter((distribution) =>
    hasDistributionCode(distribution, ["D"]),
  );
  if (codeD.length === 0) return undefined;
  const amounts = codeD.map(rowTaxable);
  return amounts.every((amount) => amount !== undefined) ? amounts : "undetermined";
}

export function form8960StatedAnswers(inputs: ResolverInputs): StatedAnswers {
  const election = inputs.factByKey.get(KEYS.nonresidentSpouseElection);
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  return {
    nonqualifiedAnnuities: nonqualifiedAnnuities(inputs),
    partnershipDispositionAdjustment: num(inputs, KEYS.partnershipDispositionAdjustment),
    nuaGain: num(inputs, KEYS.nuaGain),
    otherModifications: num(inputs, KEYS.otherModifications),
    trustMagiAdjustment: num(inputs, KEYS.trustMagiAdjustment),
    qefEarlierInclusionDistributions: num(inputs, KEYS.qefEarlierInclusionDistributions),
    allowedMiscInvestmentExpenses: num(inputs, KEYS.allowedMiscInvestmentExpenses),
    cfcSection1411gElection: yesNo(inputs, KEYS.cfcSection1411gElection),
    nonresidentSpouseElection:
      joint && isNonresidentSpouseElection(election) ? election : undefined,
    jointElectionAppliedForNiit: yesNo(inputs, KEYS.jointElectionAppliedForNiit),
  };
}

/*
 * The answers Form 8960 asks for while it files: whether a couple's section
 * 6013(g) or (h) election applies for the NIIT, the MAGI change a trust
 * indicated for a negative box 14 code H amount, and the part of a QEF's
 * distributions out of earlier inclusions when they are larger than the
 * year's inclusions (pficMagi.ts), and the gain attributable to NUA while a
 * Form 1099-R shows NUA (line5b.ts).
 */
export function statedAnswersMissing(inputs: ResolverInputs, stated: StatedAnswers): string[] {
  const negativeCodeH = k1ItemsWithRoute(inputs, "form_8960_line_7").some(
    (item) => (item.amount ?? 0) < 0,
  );
  return [
    ...(stated.nonresidentSpouseElection !== undefined
      ? missingInputs({ [KEYS.jointElectionAppliedForNiit]: stated.jointElectionAppliedForNiit })
      : []),
    ...(negativeCodeH
      ? missingInputs({ [KEYS.trustMagiAdjustment]: stated.trustMagiAdjustment })
      : []),
    ...(hasNetUnrealizedAppreciation(inputs)
      ? missingInputs({ [KEYS.nuaGain]: stated.nuaGain })
      : []),
    ...(qefDistributesEarlierEarnings(form8621Totals(inputs)?.funds ?? [])
      ? missingInputs({
          [KEYS.qefEarlierInclusionDistributions]: stated.qefEarlierInclusionDistributions,
        })
      : []),
  ];
}

/*
 * The threshold Who Must File tests the MAGI upper bound against: $125,000 for
 * a couple whose election is not applied for the NIIT, or while that answer is
 * missing (the lower threshold, so a Form 8960 is not missed); else the filing
 * status threshold.
 */
export function mustFileThreshold(
  status: string | undefined,
  stated: StatedAnswers,
): number | undefined {
  if (
    stated.nonresidentSpouseElection !== undefined &&
    stated.jointElectionAppliedForNiit !== true
  ) {
    return NIIT_THRESHOLDS.married_filing_separately;
  }
  return status ? NIIT_THRESHOLDS[status] : undefined;
}

/* Who Must File's investment income signal for line 3: a 1099-R with code D. */
export const hasNonqualifiedAnnuity = (stated: StatedAnswers): boolean =>
  stated.nonqualifiedAnnuities !== undefined;
