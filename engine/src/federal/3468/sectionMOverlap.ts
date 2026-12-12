/*
 * A Form 3468 Part VI Section M property and a Form 8933 carbon oxide
 * facility that are the same facility. "No credit will be allowed under
 * section 45V or section 45Q for any tax year with respect to any specified
 * clean hydrogen production facility or any carbon capture equipment included
 * at such facility" (irs-3468-inst-2025::sec::section-m-clean-hydrogen-production::b02),
 * and the facility is specified only when "The taxpayer makes an irrevocable
 * election" (::b03). The property fact holds that answer
 * (section48a15Election): yes keeps Section M and bars Form 8933 at the
 * facility; no files no Section M for it; missing, both forms wait.
 *
 * It reads the fact kinds directly, not facts/index.js: Form 4562's credit
 * basis (federal/4562/creditBasis.ts) reads it.
 */

import {
  getCarbonOxideFacilityFacts,
  type CarbonOxideFacilityFactValue,
} from "../../facts/kinds/carbonOxideFacility.js";
import {
  getInvestmentCreditPropertyFacts,
  type InvestmentCreditPropertyFact,
  type InvestmentCreditPropertyFactValue,
} from "../../facts/kinds/investmentCredit.js";
import { roundToPlaces } from "../../money.js";

type FactRow = { key: string; value: unknown; category: string };

/* What the election answer does to a Section M property that shares its facility. */
export type SectionMOverlap = "elected" | "not_elected" | "waits";

const COORDINATE_MATCH_PLACES = 4;

const sameText = (first: string | undefined, second: string | undefined): boolean =>
  first !== undefined &&
  second !== undefined &&
  first.trim() !== "" &&
  first.trim().toLowerCase() === second.trim().toLowerCase();

const sameDegrees = (first: number, second: number): boolean =>
  roundToPlaces(first, COORDINATE_MATCH_PLACES) === roundToPlaces(second, COORDINATE_MATCH_PLACES);

const sameCoordinates = (
  first: { latitude: number; longitude: number } | undefined,
  second: { latitude: number; longitude: number } | undefined,
): boolean =>
  first !== undefined &&
  second !== undefined &&
  sameDegrees(first.latitude, second.latitude) &&
  sameDegrees(first.longitude, second.longitude);

/* Same facility by registration number, trimmed lowercase address, or coordinates (7210/facility.ts). */
function sameFacility(
  carbonOxide: CarbonOxideFacilityFactValue,
  property: InvestmentCreditPropertyFactValue,
): boolean {
  const carbonRegs = [
    carbonOxide.transfer?.registrationNumber,
    carbonOxide.electivePayment?.registrationNumber,
  ];
  const propertyRegs = [
    property.facility.registrationNumber,
    property.transfer?.registrationNumber,
    property.electivePayment?.registrationNumber,
  ];
  const sameRegistration = carbonRegs.some((carbonReg) =>
    propertyRegs.some((propertyReg) => sameText(carbonReg, propertyReg)),
  );
  return (
    sameRegistration ||
    sameText(carbonOxide.address, property.facility.address) ||
    sameCoordinates(carbonOxide.coordinates, property.facility.coordinates)
  );
}

/* The Section M election answer of a clean hydrogen property; null for any other property. */
function electionAnswer(property: InvestmentCreditPropertyFactValue): boolean | undefined | null {
  const credit = property.credit;
  if (credit.part !== "energy") return null;
  const energy = credit.investment.property;
  return energy.section === "clean_hydrogen" ? energy.section48a15Election : null;
}

const outcomeOf = (answer: boolean | undefined): SectionMOverlap =>
  answer === undefined ? "waits" : answer ? "elected" : "not_elected";

/* The overlap of a Section M property with a Form 8933 facility on the return; undefined with none. */
export function sectionMOverlap(
  fact: InvestmentCreditPropertyFact,
  facts: ReadonlyArray<FactRow>,
): SectionMOverlap | undefined {
  const answer = electionAnswer(fact.value);
  if (answer === null) return undefined;
  const shared = getCarbonOxideFacilityFacts(facts).some((facility) =>
    sameFacility(facility.value, fact.value),
  );
  return shared ? outcomeOf(answer) : undefined;
}

/* The Section M properties at a Form 8933 facility, each with its overlap. */
export function sectionMPropertiesAt(
  facility: CarbonOxideFacilityFactValue,
  facts: ReadonlyArray<FactRow>,
): Array<{ key: string; overlap: SectionMOverlap }> {
  return getInvestmentCreditPropertyFacts(facts).flatMap((property) => {
    const answer = electionAnswer(property.value);
    if (answer === null || !sameFacility(facility, property.value)) return [];
    return [{ key: property.key, overlap: outcomeOf(answer) }];
  });
}
