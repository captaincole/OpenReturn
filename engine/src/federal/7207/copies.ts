/*
 * The copies of Form 7207 a return files: one for each facility fact, "a
 * separate Form 7207 for each facility operated to produce and sell eligible
 * components" (irs-7207-inst-2025::sec::general-instructions::b01), then one
 * separate form for the credits from pass-through entities, line 7
 * (line-7::b01). The separate form is not needed when a K-1 is the only
 * source of the credit (line-7::b01), so it files next to a facility's form,
 * or alone when the decision says the form files. Everything here is figured
 * from the facts, so Form 3800 can read every copy.
 */

import {
  getInvestmentCreditPropertyFacts,
  readAdvancedManufacturingFacilityFacts,
  type AdvancedManufacturingFacilityFact,
  type InvestmentCreditFacility,
} from "../../facts/index.js";
import { roundToPlaces } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { filedForm3468Copies } from "../3468/resolveInfo.js";
import { LINE_7_FIELD, LINE_8A_FIELD } from "./components.js";
import { line8a } from "./lines.js";
import { COORDINATE_PLACES, facilityPartI, passThroughPartI, type Cells } from "./partI.js";
import { passThroughCreditOf } from "./passThroughCredit.js";
import { facilityRows } from "./rows.js";

export const PASS_THROUGH_COPY = "pass-through";

export interface Form7207Copy {
  /* The facility fact, or "pass-through" for the separate form. */
  key: string;
  cells: Cells;
  /* Line 8a; on the separate form, line 7 alone. */
  total: number | Unsupported | undefined;
}

const SAME_FACILITY_GAP = (key: string) =>
  `Form 3468 Part III claims the section 48C credit for property at this facility (${key}), and line 6 says No. A component produced with that property cannot earn this credit (irs-7207-inst-2025::sec::line-6::b01): answer line 6 Yes and state only the components produced without it.`;
const UNKNOWN_LOCATION_GAP = (key: string) =>
  `Form 3468 Part III claims the section 48C credit for a property (${key}), and line 6 says No, but the facts do not give both locations, so the engine cannot tell whether that property is part of this facility (irs-7207-inst-2025::sec::line-6::b01). State the address of the facility and of the property.`;
const CONTRACT_MANUFACTURING_GAP =
  "A credit claimed under a contract manufacturing designation requires signed Appendix A certification statements from all parties (26 CFR section 1.45X-1(c)(3)(iii)-(v); irs-7207-inst-2025::sec::attach-to-form-7207::b01), which the engine does not generate. If this third-party facility is leased rather than under a contract manufacturing agreement, state contractManufacturing false.";
const RELATED_PERSON_ELECTION_GAP =
  "A section 45X(a)(3)(B) Related Person Election requires mandatory Appendix B disclosures and trade-or-business election scope across all related-person sales (IRC section 45X(a)(3)(B)(ii); 26 CFR section 1.45X-2(d)(3)(i), (d)(4)(i); irs-7207-inst-2025::sec::line-5::b01), which the engine does not model.";

const STREET_ABBREVIATIONS: Record<string, string> = {
  alley: "aly",
  aly: "aly",
  avenue: "ave",
  av: "ave",
  ave: "ave",
  boulevard: "blvd",
  blvd: "blvd",
  building: "bldg",
  bldg: "bldg",
  circle: "cir",
  cir: "cir",
  court: "ct",
  ct: "ct",
  drive: "dr",
  dr: "dr",
  east: "e",
  expressway: "expy",
  expy: "expy",
  floor: "fl",
  flr: "fl",
  fl: "fl",
  freeway: "fwy",
  fwy: "fwy",
  highway: "hwy",
  hwy: "hwy",
  lane: "ln",
  ln: "ln",
  north: "n",
  northeast: "ne",
  northwest: "nw",
  parkway: "pkwy",
  pkwy: "pkwy",
  place: "pl",
  pl: "pl",
  point: "pt",
  pt: "pt",
  road: "rd",
  rd: "rd",
  room: "rm",
  rm: "rm",
  south: "s",
  southeast: "se",
  southwest: "sw",
  square: "sq",
  sq: "sq",
  street: "st",
  str: "st",
  st: "st",
  suite: "ste",
  ste: "ste",
  terrace: "ter",
  terr: "ter",
  ter: "ter",
  trail: "trl",
  trl: "trl",
  turnpike: "tpke",
  tpke: "tpke",
  west: "w",
  crossing: "xing",
  xing: "xing",
};

/* An address normalized for case, punctuation, whitespace, and common street abbreviations. */
const addressWords = (address: string): string =>
  address
    .toLowerCase()
    .replace(/[.'’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => STREET_ABBREVIATIONS[word] ?? word)
    .join(" ");

function sameAddressPair(
  first: string | undefined,
  second: string | undefined,
): boolean | undefined {
  if (first === undefined || second === undefined) return undefined;
  const left = addressWords(first);
  const right = addressWords(second);
  if (left === "" || right === "") return undefined;
  return left === right;
}

const sameDegrees = (first: number, second: number): boolean =>
  roundToPlaces(first, COORDINATE_PLACES) === roundToPlaces(second, COORDINATE_PLACES);

function sameCoordinates(
  first: { latitude: number; longitude: number } | undefined,
  second: { latitude: number; longitude: number } | undefined,
): boolean | undefined {
  if (first === undefined || second === undefined) return undefined;
  return (
    sameDegrees(first.latitude, second.latitude) && sameDegrees(first.longitude, second.longitude)
  );
}

/*
 * Check both normalized addresses and 6-decimal-rounded coordinates whenever
 * present: true if either matches, false if at least one comparable pair exists
 * and neither matches, and undefined otherwise.
 */
function sameLocation(
  facility: AdvancedManufacturingFacilityFact["value"],
  property: InvestmentCreditFacility,
): boolean | undefined {
  const sameAddress = sameAddressPair(facility.address, property.address);
  const sameCoords = sameCoordinates(facility.coordinates, property.coordinates);
  if (sameAddress === true || sameCoords === true) return true;
  if (sameAddress === false || sameCoords === false) return false;
  return undefined;
}

/*
 * "You can't claim the advanced manufacturing production credit for eligible
 * components produced using any property that is part of a facility for which
 * a credit under section 48C was previously taken" (irs-7207-inst-2025::sec::line-6::b01).
 * A facility that answers line 6 No while a Form 3468 Part III property of the
 * return is there, or may be there, is a gap: both credits are never claimed.
 */
export function section48cConflict(
  inputs: ResolverInputs,
  facility: AdvancedManufacturingFacilityFact["value"],
): string | undefined {
  if (facility.section48cProperty) return undefined;
  const filed = new Set(filedForm3468Copies(inputs).map((copy) => copy.key));
  const advancedEnergy = getInvestmentCreditPropertyFacts(inputs.facts).filter(
    (fact) => fact.value.credit.part === "advanced_energy" && filed.has(fact.key),
  );
  for (const property of advancedEnergy) {
    const same = sameLocation(facility, property.value.facility);
    if (same === true) return SAME_FACILITY_GAP(property.key);
    if (same === undefined) return UNKNOWN_LOCATION_GAP(property.key);
  }
  return undefined;
}

const firstGap = (values: ReadonlyArray<number | Unsupported>): Unsupported | undefined =>
  values.find((value): value is Unsupported => typeof value !== "number");

function facilityCopyGap(
  inputs: ResolverInputs,
  facility: AdvancedManufacturingFacilityFact["value"],
  columnE: ReadonlyArray<number | Unsupported>,
): Unsupported | undefined {
  if (
    facility.contractManufacturing === true ||
    (facility.owner !== undefined && facility.contractManufacturing !== false)
  ) {
    return unsupported(CONTRACT_MANUFACTURING_GAP);
  }
  if (facility.relatedPersonElection === true) {
    return unsupported(RELATED_PERSON_ELECTION_GAP);
  }
  const conflict = section48cConflict(inputs, facility);
  if (conflict !== undefined) return unsupported(conflict);
  return firstGap(columnE);
}

/* One facility's Form 7207. Line 7 stays blank: the separate form carries it (line-7::b01). */
export function facilityCopy(
  inputs: ResolverInputs,
  fact: AdvancedManufacturingFacilityFact,
): Form7207Copy {
  const { cells, columnE } = facilityRows(fact.value);
  const gap = facilityCopyGap(inputs, fact.value, columnE);
  const numbers = columnE.filter((value): value is number => typeof value === "number");
  const total = gap ?? (columnE.length === 0 ? undefined : line8a(numbers, undefined));
  return {
    key: fact.key,
    cells: { ...facilityPartI(fact.value), ...cells, [LINE_8A_FIELD]: total },
    total,
  };
}

/* The separate form: line 7, and line 8a, which adds only line 7 on it. */
export function passThroughCopy(inputs: ResolverInputs): Form7207Copy | undefined {
  const line7 = passThroughCreditOf(inputs);
  if (line7 === undefined) return undefined;
  return {
    key: PASS_THROUGH_COPY,
    cells: { ...passThroughPartI(), [LINE_7_FIELD]: line7, [LINE_8A_FIELD]: line7 },
    total: line7,
  };
}

/* Every copy, the facilities in the order recorded and the separate form last. */
export function form7207Copies(inputs: ResolverInputs): Form7207Copy[] {
  const { facilities } = readAdvancedManufacturingFacilityFacts(inputs.facts);
  const copies = facilities.map((fact) => facilityCopy(inputs, fact));
  const separate = passThroughCopy(inputs);
  return separate === undefined ? copies : [...copies, separate];
}
