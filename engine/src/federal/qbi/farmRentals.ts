/*
 * A Form 4835 farm rental as a QBI trade or business. "The ownership and
 * rental of real property may constitute a trade or business"; the Rev. Proc.
 * 2019-38 safe harbor, a section 162 trade or business, or a rental to a
 * commonly controlled business makes it one
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b04). The owner
 * answers, as for a Schedule E rental (facts/kinds/farmRental.ts
 * qualifiedBusiness). Its QBI is the amount it adds to income this year: Form
 * 4835 line 32, or the deductible loss of line 34c (Schedule E line 40's
 * part); a loss the passive or at-risk rules suspend is not QBI
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b16).
 */

import { getFarmRentalFacts, isFarmRentalFactKey, type FarmRentalFact } from "../../facts/index.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { isGap } from "../4835/lines.js";
import { resolve4835Info } from "../4835/resolveInfo.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import type { QbiBusiness } from "./filingInfo.js";

/* The farm rentals on this return: a spouse's farm only on a joint return (as Form 4835). */
function farmRentalsOnReturn(inputs: ResolverInputs): FarmRentalFact[] {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  return getFarmRentalFacts(inputs.facts).filter(
    ({ value }) => joint || (value.owner ?? "taxpayer") !== "spouse",
  );
}

/* Farm rentals whose QBI answer is missing: Cade asks for the farm rental again. */
export function farmRentalsWithoutQbiAnswer(inputs: ResolverInputs): string[] {
  return farmRentalsOnReturn(inputs)
    .filter(({ value }) => value.qualifiedBusiness === undefined)
    .map(({ key }) => key);
}

export const isFarmRental = (business: QbiBusiness): boolean =>
  business.kind === "rental" && isFarmRentalFactKey(business.factKey);

/*
 * One row for each farm rental its owner calls a trade or business. Renting
 * farmland is none of the fields of a specified service trade or business
 * (usc-26-2025::sec::s199a::d-2), so the row is not one. A gap of the farm's
 * Form 4835 (a prior-year loss, Form 8582 or 6198) is its QBI's gap.
 */
export function qbiFarmRentals(inputs: ResolverInputs): QbiBusiness[] {
  const qualified = farmRentalsOnReturn(inputs).filter(
    ({ value }) => value.qualifiedBusiness === true,
  );
  if (qualified.length === 0) return [];
  const form4835 = resolve4835Info(inputs);
  return qualified.map(({ key, value }): QbiBusiness => {
    const net = form4835.farmRentals?.find((farm) => farm.factKey === key)?.net;
    const gap = form4835.form4835Gap ?? (isGap(net) ? net.gap : undefined);
    return {
      factKey: key,
      kind: "rental",
      owner: value.owner === "spouse" ? "spouse" : "taxpayer",
      name: value.farmName ?? "Farm rental",
      ein: value.ein,
      specifiedService: false,
      farmRentalQbi: typeof net === "number" ? net : undefined,
      qbiGap: gap === undefined ? undefined : `Form 4835: ${gap}`,
      w2WagesPaid: value.w2WagesPaid,
      qualifiedPropertyUbia: value.qualifiedPropertyUbia,
    };
  });
}
