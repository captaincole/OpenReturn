/*
 * One facility cannot take both electricity production credits: "You can't
 * claim a section 45Y credit for the same qualified facility for which you
 * are claiming a credit under section 45 ... for the tax year or any prior tax
 * year" (irs-7211-inst-2025::sec::how-to-claim-the-credit::b01). A facility
 * whose construction began before 2025 and that was placed in service in 2025
 * fits both Form 8835 (section 45) and Form 7211 (section 45Y), so the facts
 * can state it on both. The engine does not pick one: when a Form 8835
 * facility and a Form 7211 facility have the same normalized address,
 * 6-decimal-rounded coordinates, or registration number (the OR-based
 * location and registration test Form 8835 also uses for Form 3468 properties,
 * where Form 8835 additionally guards when neither location pair proves them
 * distinct), the credit of each is a gap.
 */

import {
  getCleanElectricityFacilityFacts,
  getRenewableElectricityFacilityFacts,
  type CleanElectricityFacilityFactValue,
  type RenewableElectricityFacilityFactValue,
} from "../facts/index.js";
import { roundToPlaces } from "../money.js";
import type { ResolverInputs } from "../resolverInputs.js";

export const BOTH_PRODUCTION_CREDITS_GAP =
  "A Form 8835 facility and a Form 7211 facility have the same address, coordinates or registration number, and a facility cannot take the section 45Y credit and the section 45 credit (irs-7211-inst-2025::sec::how-to-claim-the-credit::b01): state only one of them.";

const COORDINATE_PLACES = 6;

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

interface FacilityPlace {
  address?: string;
  coordinates?: { latitude: number; longitude: number };
  registrationNumbers: ReadonlyArray<string | undefined>;
}

/* An address normalized for case, punctuation, whitespace, and common street abbreviations. */
export const addressWords = (address: string): string =>
  address
    .toLowerCase()
    .replace(/[.'’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => STREET_ABBREVIATIONS[word] ?? word)
    .join(" ");

export function sameAddressPair(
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

export function sameCoordinates(
  first: { latitude: number; longitude: number } | undefined,
  second: { latitude: number; longitude: number } | undefined,
): boolean | undefined {
  if (first === undefined || second === undefined) return undefined;
  return (
    sameDegrees(first.latitude, second.latitude) && sameDegrees(first.longitude, second.longitude)
  );
}

const normalizedCode = (text: string | undefined): string | undefined => {
  const trimmed = text?.trim().toLowerCase();
  return trimmed ? trimmed : undefined;
};

export function sameRegistrationNumbers(
  left: ReadonlyArray<string | undefined>,
  right: ReadonlyArray<string | undefined>,
): boolean {
  const rightSet = new Set(
    right.map(normalizedCode).filter((code): code is string => code !== undefined),
  );
  if (rightSet.size === 0) return false;
  return left.some((code) => {
    const clean = normalizedCode(code);
    return clean !== undefined && rightSet.has(clean);
  });
}

function samePlace(here: FacilityPlace, there: FacilityPlace): boolean {
  return (
    sameCoordinates(here.coordinates, there.coordinates) === true ||
    sameRegistrationNumbers(here.registrationNumbers, there.registrationNumbers) ||
    sameAddressPair(here.address, there.address) === true
  );
}

const renewablePlace = (value: RenewableElectricityFacilityFactValue): FacilityPlace => ({
  address: value.address,
  coordinates: value.coordinates,
  registrationNumbers: value.transfer ? [value.transfer.registrationNumber] : [],
});

const cleanPlace = (value: CleanElectricityFacilityFactValue): FacilityPlace => ({
  address: value.address,
  coordinates: value.coordinates,
  registrationNumbers: [
    value.transfer?.registrationNumber,
    value.electivePayment?.registrationNumber,
  ].filter((number): number is string => number !== undefined),
});

/* A Form 7211 facility that is this Form 8835 facility. */
export function renewableFacilityOnForm7211(
  inputs: ResolverInputs,
  value: RenewableElectricityFacilityFactValue,
): boolean {
  const here = renewablePlace(value);
  return getCleanElectricityFacilityFacts(inputs.facts).some((fact) =>
    samePlace(here, cleanPlace(fact.value)),
  );
}

/* A Form 8835 facility (no section 1603 grant) that is this Form 7211 facility. */
export function cleanFacilityOnForm8835(
  inputs: ResolverInputs,
  value: CleanElectricityFacilityFactValue,
): boolean {
  const here = cleanPlace(value);
  return getRenewableElectricityFacilityFacts(inputs.facts)
    .filter((fact) => fact.value.section1603Grant !== true)
    .some((fact) => samePlace(here, renewablePlace(fact.value)));
}
