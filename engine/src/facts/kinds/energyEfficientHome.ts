/*
 * Form 8908, the energy efficient home credit (section 45L). "Eligible
 * contractors use Form 8908 to claim a credit for each qualified new energy
 * efficient home acquired by another person during the tax year for use as a
 * residence" (irs-8908-inst-2025::sec::purpose-of-form::b01). One fact is one
 * home (one dwelling unit) the taxpayer built, or had built, and that another
 * person bought or leased during 2025. The taxpayer states each answer from
 * the home's sale or lease records and its Energy Star or zero energy ready
 * home certification; no official form holds them.
 *
 * A credit on a Schedule K-1 is not stated here: the K-1 fact holds it (box 15
 * or box 13, code AM, passThrough), and Form 8908 line 7 adds it.
 */

import { isIsoDate } from "./depreciation.js";
import type { PassiveCreditActivity } from "./generalBusinessCredit.js";

type FactRow = { key: string; value: unknown; category: string };

/* The Energy Star program the home is eligible to participate in (energy-saving-requirements::b01). */
export type EnergyStarProgram =
  "residential_new_construction" | "manufactured_new_homes" | "multifamily_new_construction";

/*
 * The certification the home has: the Energy Star single-family or
 * multifamily requirements, or a zero energy ready home under the Department
 * of Energy's program (energy-saving-requirements::b01, ::b02).
 */
export type HomeCertification = "energy_star" | "zero_energy_ready";

/*
 * Where the home's cost sits on the return, which the credit lowers: "you must
 * reduce the expenses incurred in the construction of each new home by the
 * amount of the credit when figuring your basis in the property"
 * (part-i-information-about-your::b01).
 * - rental: a leased home held as rental property, the 2025 asset of the
 *   Schedule E property (its depreciation fact) with this description.
 * - business_asset: a leased home held by a Schedule C business, the 2025
 *   asset of the business with this description.
 * - inventory: a home sold by a Schedule C business: its cost is in the cost
 *   of goods sold (Schedule C Part III).
 */
export type HomeCostIn =
  | { kind: "rental"; rentalKey: string; asset: string }
  | { kind: "business_asset"; businessKey: string; asset: string }
  | { kind: "inventory"; businessKey: string };

export interface EnergyEfficientHomeFactValue {
  /* Part III columns (a) to (d); the ZIP code has nine digits (part-iii-qualified-homes-addresses::b01). */
  address: { street: string; city: string; state: string; zip: string };
  program: EnergyStarProgram;
  certification: HomeCertification;
  /*
   * Lines 3 to 6: the laborers and mechanics who built the home were paid
   * prevailing wages (energy-star-multifamily-new-construction-regional::b01).
   * Asked only for a multifamily home; Form 7220 is filed with it.
   */
  prevailingWage?: boolean;
  /* YYYY-MM-DD: the day construction of the home was substantially completed (after August 8, 2005). */
  substantiallyCompletedOn: string;
  /* YYYY-MM-DD: the day another person bought or leased the home for use as a residence. */
  acquiredOn: string;
  /* Item A: the taxpayer is the home's eligible contractor and took part in its Energy Star program. */
  eligibleContractor: boolean;
  /* Item B: the taxpayer had a basis in the home during its construction and before it was acquired. */
  basisDuringConstruction: boolean;
  /* Item C: a certifier issued the certification before the home was acquired. */
  certifiedBeforeAcquisition: boolean;
  /* Part II columns (a) and (b): the certifier and the two-letter state where it is located. */
  certifier: { name: string; state: string };
  /* Part II column (d): the certification was modified from the original one; absent means no. */
  certificationModified?: boolean;
  costIn: HomeCostIn;
  /* From an activity that is passive for the taxpayer: Form 3800 column (d), Form 8582-CR. */
  passive: boolean;
  passiveActivity?: PassiveCreditActivity;
}

export interface EnergyEfficientHomeFact {
  key: string;
  value: EnergyEfficientHomeFactValue;
}

const HOME_CATEGORY = "other";
const HOME_PREFIX = "energy_efficient_home.";

export const makeEnergyEfficientHomeFactKey = (slug: string) => `${HOME_PREFIX}${slug}`;

export const isEnergyEfficientHomeFactKey = (key: string) =>
  key.startsWith(HOME_PREFIX) &&
  key.length > HOME_PREFIX.length &&
  !key.slice(HOME_PREFIX.length).includes(".");

const PROGRAMS: ReadonlyArray<EnergyStarProgram> = [
  "residential_new_construction",
  "manufactured_new_homes",
  "multifamily_new_construction",
];
const CERTIFICATIONS: ReadonlyArray<HomeCertification> = ["energy_star", "zero_energy_ready"];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const isText = (value: unknown) => typeof value === "string" && value !== "";
const isOptionalBoolean = (value: unknown) => value === undefined || typeof value === "boolean";

const hasTexts = (value: unknown, names: ReadonlyArray<string>) =>
  isRecord(value) && names.every((name) => isText(value[name]));

function isCostIn(value: unknown): value is HomeCostIn {
  if (!isRecord(value)) return false;
  if (value.kind === "rental") return hasTexts(value, ["rentalKey", "asset"]);
  if (value.kind === "business_asset") return hasTexts(value, ["businessKey", "asset"]);
  return value.kind === "inventory" && isText(value.businessKey);
}

/* The answers every home has, whatever its program. */
const hasItems = (fact: Record<string, unknown>) =>
  typeof fact.eligibleContractor === "boolean" &&
  typeof fact.basisDuringConstruction === "boolean" &&
  typeof fact.certifiedBeforeAcquisition === "boolean" &&
  typeof fact.passive === "boolean";

function isEnergyEfficientHome(value: unknown): value is EnergyEfficientHomeFactValue {
  if (!isRecord(value)) return false;
  return (
    hasTexts(value.address, ["street", "city", "state", "zip"]) &&
    PROGRAMS.includes(value.program as EnergyStarProgram) &&
    CERTIFICATIONS.includes(value.certification as HomeCertification) &&
    isOptionalBoolean(value.prevailingWage) &&
    isIsoDate(value.substantiallyCompletedOn) &&
    isIsoDate(value.acquiredOn) &&
    hasItems(value) &&
    hasTexts(value.certifier, ["name", "state"]) &&
    isOptionalBoolean(value.certificationModified) &&
    isCostIn(value.costIn)
  );
}

/* Every home fact, in the order recorded (Part III lists them in this order); a malformed one is left out and listed. */
export function readEnergyEfficientHomeFacts(facts: ReadonlyArray<FactRow>): {
  homes: EnergyEfficientHomeFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (row) => row.category === HOME_CATEGORY && isEnergyEfficientHomeFactKey(row.key),
  );
  return {
    homes: rows
      .filter((row) => isEnergyEfficientHome(row.value))
      .map((row) => ({ key: row.key, value: row.value as EnergyEfficientHomeFactValue })),
    malformedKeys: rows.filter((row) => !isEnergyEfficientHome(row.value)).map((row) => row.key),
  };
}
