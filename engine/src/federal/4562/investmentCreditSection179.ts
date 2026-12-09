/*
 * Coordination between Form 4562 Part I (section 179) and Form 3468
 * investment credit basis. "Investment credit property does not include ...
 * Certain MACRS business property to the extent it has been expensed under
 * section 179" (irs-3468-inst-2025::sec::investment-credit-property::b01;
 * IRC § 179(a); 26 CFR § 1.179-1(f)(1)).
 *
 * Lives under federal/4562/ with no dependency on 3468/ so both
 * 4562/creditBasis.ts and 3468/copies.ts can call it without an import cycle.
 */

import type { ActivityDepreciation, ScopedDepreciation } from "../../facts/kinds/depreciation.js";
import type {
  InvestmentCreditPart,
  InvestmentCreditPropertyFact,
} from "../../facts/kinds/investmentCredit.js";
import { isRentalFactKey } from "../../facts/kinds/rental.js";
import { atLeast, sum } from "../../money.js";
import { businessBasis, placedIn2025 } from "./assets.js";
import { withAllowedSection179 } from "./eligibility.js";

export type InvestmentCreditSection179Activity = {
  key: string;
  value: { depreciation?: ActivityDepreciation; tradeOrBusiness?: boolean };
};

const SECTION_179_OVERLAP_GAP = (
  factKey: string,
  asset: string,
  creditBasis: number,
  remainingBasis: number,
  section179: number,
) =>
  `Form 3468 property ${factKey} claims credit basis of $${creditBasis} on Form 4562 asset "${asset}", exceeding its remaining basis of $${remainingBasis} after the $${section179} section 179 expense deduction: property expensed under section 179 is not investment credit property (irs-3468-inst-2025::sec::investment-credit-property::b01; IRC § 179(a); 26 CFR § 1.179-1(f)(1)).`;

/* Total stated basis on a Form 3468 property fact. */
export function investmentCreditBasis(credit: InvestmentCreditPart): number {
  switch (credit.part) {
    case "advanced_coal_gasification": {
      const inv = credit.investment;
      return sum(
        inv.integratedGasification,
        inv.advancedCoal,
        inv.advancedCoalSequestration,
        inv.gasificationSequestration,
        inv.otherGasification,
      );
    }
    case "advanced_energy":
      return credit.investment.qualifiedInvestment;
    case "advanced_manufacturing":
      return credit.investment.basis;
    case "clean_electricity":
      return sum(credit.investment.facilityBasis, credit.investment.storageBasis);
    case "energy": {
      const property = credit.investment.property;
      return property.section === "fuel_cell"
        ? sum(property.before2008?.basis, property.after2008?.basis)
        : property.basis;
    }
    case "rehabilitation":
      return credit.investment.qualifiedExpenditures;
  }
}

function scopedDepreciationOf(
  activity: InvestmentCreditSection179Activity,
): ScopedDepreciation | undefined {
  const depreciation = activity.value.depreciation;
  if (depreciation === undefined) return undefined;
  return isRentalFactKey(activity.key)
    ? { ...depreciation, rental: { tradeOrBusiness: activity.value.tradeOrBusiness } }
    : depreciation;
}

/*
 * Returns an unsupported gap reason when a Form 3468 property links a 2025
 * Form 4562 asset with an allowed section 179 election and its credit basis
 * exceeds the asset's remaining post-section-179 business basis.
 */
export function investmentCreditSection179Gap(
  fact: InvestmentCreditPropertyFact,
  activities: readonly InvestmentCreditSection179Activity[],
): string | undefined {
  const link = fact.value.depreciationAsset;
  if (link === undefined || link === "none") return undefined;
  const activity = activities.find((each) => each.key === link.activityKey);
  const scoped = activity ? scopedDepreciationOf(activity) : undefined;
  if (!scoped) return undefined;
  const asset = scoped.assets?.find(
    (each) => placedIn2025(each) && each.description === link.asset,
  );
  if (!asset) return undefined;
  const allowedAsset = withAllowedSection179(scoped).assets?.find(
    (each) => placedIn2025(each) && each.description === link.asset,
  );
  const section179 = allowedAsset?.section179Elected ?? 0;
  if (section179 <= 0) return undefined;
  const remainingBasis = atLeast(0, businessBasis(asset) - section179);
  const creditBasis = investmentCreditBasis(fact.value.credit);
  if (creditBasis > remainingBasis) {
    return SECTION_179_OVERLAP_GAP(fact.key, link.asset, creditBasis, remainingBasis, section179);
  }
  return undefined;
}
