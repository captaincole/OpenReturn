/*
 * What Schedule P (540NR)'s resolver reads from the return's facts beyond
 * Schedule P (540)'s answers (resolveInfo.ts): a servicemember domiciled
 * outside California and the military pay (law audit schedule-p-540nr-F1), a
 * trade or business that makes the AMTI exclusion a question (F19), the
 * interest of a portfolio royalty on federal Schedule E (F4), and a stated
 * California NOL in Schedule CA (540NR) column E (F17).
 */

import {
  CA_AMT_KEYS,
  CA_MILITARY_PAY_KEY,
  isCaAmtiExclusion,
  isServicememberDomiciledOutsideCa,
  k1FormOfKey,
  readCaCaliforniaAmounts,
  readCaResidencyFact,
  readK1Facts,
  statedBusinessesOnReturn,
  statedFarmsOnReturn,
  statedRentalsOnReturn,
} from "../../../facts/index.js";
import { roundDollars, sum } from "../../../money.js";
import { filingStatusOf, num, type ResolverInputs } from "../../../resolverInputs.js";

const isJoint = (inputs: ResolverInputs) => filingStatusOf(inputs) === "married_filing_jointly";

/*
 * "If you are a military servicemember domiciled outside of California,
 * subtract your military pay from your federal AGI"
 * (ca-540nr-sched-p-inst-2025::sec::part-i-alternative-minimum-taxable-income::b01).
 * A person of this return whose Schedule CA (540NR) Part I line 2b names a
 * station and line 2a a domicile other than California; the spouse only on a
 * joint return, where the spouse's pay is in this federal AGI.
 */
export function hasServicememberDomiciledOutsideCa(inputs: ResolverInputs): boolean {
  const taxpayer = readCaResidencyFact(inputs.facts, "taxpayer");
  const spouse = isJoint(inputs) ? readCaResidencyFact(inputs.facts, "spouse") : undefined;
  return isServicememberDomiciledOutsideCa(taxpayer) || isServicememberDomiciledOutsideCa(spouse);
}

/* The stated military pay (CA_MILITARY_PAY_KEY), asked of a return with such a servicemember. */
export function militaryPayAnswer(inputs: ResolverInputs): Record<string, unknown> {
  return hasServicememberDomiciledOutsideCa(inputs)
    ? { [CA_MILITARY_PAY_KEY]: num(inputs, CA_MILITARY_PAY_KEY) }
    : {};
}

/* The K-1 forms of an owner of a trade or business: a partnership or an S corporation. */
const OWNERSHIP_K1_FORMS: readonly string[] = ["1065", "8865", "1120-S"];

/*
 * "Qualified taxpayers must exclude income from any trade or business when
 * figuring AMTI" (ca-540nr-sched-p-inst-2025::sec::line-17-amti-exclusion::b01);
 * a qualified taxpayer owns "a trade or business, or [has] an ownership interest"
 * in one, with aggregate gross receipts under $1,000,000 (ca-rtc-2025::sec::s17062::b-4-A).
 * The return shows such an interest by a Schedule C business, a Schedule F
 * farm, or a partnership or S corporation K-1.
 */
export function ownsTradeOrBusiness(inputs: ResolverInputs): boolean {
  const joint = isJoint(inputs);
  return (
    statedBusinessesOnReturn(inputs.facts, joint).businesses.length > 0 ||
    statedFarmsOnReturn(inputs.facts, joint).farms.length > 0 ||
    readK1Facts(inputs.facts).k1s.some(({ key }) =>
      OWNERSHIP_K1_FORMS.includes(k1FormOfKey(key) ?? ""),
    )
  );
}

/* The AMTI exclusion (ca_amt.amti_exclusion), asked of an owner of a trade or business. */
export function amtiExclusionAnswer(inputs: ResolverInputs): Record<string, unknown> {
  if (!ownsTradeOrBusiness(inputs)) return {};
  const fact = inputs.factByKey.get(CA_AMT_KEYS.amtiExclusion);
  return { [CA_AMT_KEYS.amtiExclusion]: isCaAmtiExclusion(fact) ? fact : undefined };
}

/*
 * The interest a portfolio royalty deducts on federal Schedule E (lines 12
 * and 13). A portfolio royalty is property held for investment
 * (ca-3526-inst-2025::sec::line-1::b03), so its interest is investment
 * interest: "if you reported investment interest expense on federal Schedule
 * E, follow the instructions above for completing form FTB 3526"
 * (ca-540nr-sched-p-inst-2025::sec::line-7-investment-interest-expense-adjustment::b02).
 */
export function royaltyInvestmentInterest(inputs: ResolverInputs): number {
  const { properties } = statedRentalsOnReturn(inputs.facts, isJoint(inputs));
  const interest = properties
    .filter(({ value }) => value.propertyType === "royalties")
    .filter(({ value }) => value.royaltyActivity === "portfolio")
    .map(({ value }) => sum(value.expenses?.mortgageInterest, value.expenses?.otherInterest));
  return roundDollars(sum(...interest));
}

/* Schedule CA (540NR) lines 9b1 to 9b3, column E: a stated California NOL deduction (Part II line 26). */
export function statesCaliforniaNol(inputs: ResolverInputs): boolean {
  const stated = readCaCaliforniaAmounts(inputs.facts);
  const lines = ["b9b1", "b9b2", "b9b3"] as const;
  return lines.some((line) => (stated[line] ?? 0) !== 0);
}
