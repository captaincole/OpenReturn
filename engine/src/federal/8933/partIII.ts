/*
 * Part III of a facility's Form 8933, lines 1a to 6 (irs-8933-face-2025::sec::face-part-iii::b01
 * to face-part-iii-2::b02), from the facility fact, the Schedules E the
 * taxpayer made for it (lines 1e, 2e and 3e) and the rate table (rates.ts).
 */

import {
  getInvestmentCreditPropertyFacts,
  type CarbonOxideFacilityFactValue,
  type CarbonOxidePath,
  type CarbonOxideTonnage,
  type InvestmentCreditPropertyFactValue,
} from "../../facts/index.js";
import { roundToPlaces } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { filedForm3468Copies } from "../3468/resolveInfo.js";
import {
  gapCells,
  rateText,
  ratioText,
  tonsText,
  withPrefix,
  type Cells,
  type CellValue,
} from "./cells.js";
import { ownPathCertificationGap } from "./certifications.js";
import { tonsAllowedToOthers } from "./election.js";
import {
  bondReduction,
  creditBeforeReduction,
  DISPLACEMENT_FACTOR_PLACES,
  storagePathLines,
  utilizationLines,
  type PathLines,
} from "./lines.js";
import { meetsIncreasedAmount } from "./partI.js";
import {
  captureMinimumGap,
  facilityQualificationGap,
  waitsForCaptureDesign,
} from "./qualification.js";
import { AFTER_2022_FROM, rateOf, rateTierOf } from "./rates.js";

export { captureMinimumGap };

export const PAGE_3 = "2.part3.";
export const PAGE_4 = "3.part3.";

/* The keys of lines 1 and 2, in order a to i. */
const STORAGE_KEYS: Readonly<Record<"disposal" | "injection", string[]>> = {
  disposal: [
    "1a_tons_captured_at_disposal",
    "1b_tons_stored_by_you",
    "1c_tons_stored_by_another",
    "1d_total_tons_stored",
    "1e_tons_credit_allowed_to_another",
    "1f_net_tons_stored",
    "1g_credit_rate",
    "1h_tons_times_rate",
    "1i_increased_credit_amount",
  ],
  injection: [
    "2a_tons_captured_at_injection",
    "2b_tons_injected_by_you",
    "2c_tons_injected_by_another",
    "2d_total_tons_injected",
    "2e_tons_credit_allowed_to_another",
    "2f_net_tons_injected",
    "2g_credit_rate",
    "2h_tons_times_rate",
    "2i_increased_credit_amount",
  ],
};

const UTILIZATION_KEYS = [
  "3a_tons_measured_at_utilization",
  "3b_tons_utilized_by_you",
  "3c_tons_utilized_by_another",
  "3d_add_lines_3b_3c",
  "3e_tons_credit_allowed_to_another",
  "3f_subtract_3e_from_3d",
  "3g_displacement_factor_whole",
  "3g_displacement_factor_decimal",
  "3h_multiply_3f_by_3g",
  "3i_credit_rate",
  "3j_multiply_3h_by_3i",
  "3k_increased_credit_amount",
];

export const LINE_4 = "4_credit_before_reduction";
const BOND_KEYS = [
  "5a_tax_exempt_bond_ratio",
  "5b_multiply_4_by_5a",
  "5c_multiply_4_by_15_percent",
  "5d_smaller_of_5b_5c",
];
export const LINE_6 = "6_subtract_5d_from_4";

const PRE_2023_BOND_GAP =
  "For a facility placed in service before 2023, tax-exempt bond financing reduces the credit under the section 142 coordination rule, by up to 50% (irs-8933-inst-2025::sec::coordination-with-section-142-bond::b01), and the form has no line for it.";

const NO_CONTRACTING_PARTIES_GAP =
  "Carbon oxide disposed of, injected, or utilized by another person qualifies for the credit only if the taxpayer contractually ensures it under a binding written contract (Part I line 26; IRC § 45Q(f)(3)(A)(ii); 26 CFR § 1.45Q-1(h)(1)-(2)).";

const EXCESS_ELECTED_TONS_GAP =
  "Metric tons elected to other parties (lines 1e, 2e, or 3e) cannot exceed metric tons disposed of, injected, or utilized by another person (lines 1c, 2c, or 3c) or total metric tons (lines 1d, 2d, or 3d) (IRC § 45Q(f)(3)(B)).";

const SECTION_M_OVERLAP_GAP =
  "A Form 3468 Part VI Section M clean hydrogen facility on this return matches this facility's registration number, address, or coordinates: no section 45Q credit is allowed for any specified clean hydrogen production facility or carbon capture equipment included at such facility (IRC § 48(a)(15)(B); irs-3468-inst-2025::sec::section-m-clean-hydrogen-production::b02).";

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
function sameCleanHydrogenFacility(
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
  if (
    carbonRegs.some((carbonReg) =>
      propertyRegs.some((propertyReg) => sameText(carbonReg, propertyReg)),
    )
  )
    return true;
  if (sameText(carbonOxide.address, property.facility.address)) return true;
  return sameCoordinates(carbonOxide.coordinates, property.facility.coordinates);
}

/* IRC § 48(a)(15)(B): no § 45Q credit when a filed Form 3468 Section M clean hydrogen facility matches this facility. */
function cleanHydrogenOverlapGap(
  inputs: ResolverInputs,
  facility: CarbonOxideFacilityFactValue,
): string | undefined {
  const filed = new Set(filedForm3468Copies(inputs).map((copy) => copy.key));
  const overlaps = getInvestmentCreditPropertyFacts(inputs.facts).some(
    (property) =>
      filed.has(property.key) &&
      property.value.credit.part === "energy" &&
      property.value.credit.investment.property.section === "clean_hydrogen" &&
      sameCleanHydrogenFacility(facility, property.value),
  );
  return overlaps ? SECTION_M_OVERLAP_GAP : undefined;
}

/* The tons of lines a to f, printed. */
function tonCells(keys: string[], lines: PathLines): Cells {
  return {
    [keys[0]!]: tonsText(lines.a),
    [keys[1]!]: tonsText(lines.b),
    [keys[2]!]: tonsText(lines.c),
    [keys[3]!]: tonsText(lines.d),
    [keys[4]!]: tonsText(lines.e),
    [keys[5]!]: tonsText(lines.f),
  };
}

/* Line 3g in its two comb boxes: the digit before the point and two after ("0.85" → "0", "85"). */
function displacementBoxes(factor: number): [string, string] {
  const [whole, decimals] = String(factor).split(".");
  return [whole ?? "0", (decimals ?? "").padEnd(DISPLACEMENT_FACTOR_PLACES, "0")];
}

interface PathFigures {
  cells: Cells;
  /* Line 1i, 2i or 3k; a gap with the rate's. */
  increased: CellValue;
}

/* One path's lines, the rate's gap on its rate and credit lines, blank credit lines while line 33 waits. */
function pathCells(
  inputs: ResolverInputs,
  facility: CarbonOxideFacilityFactValue,
  path: CarbonOxidePath,
  tons: CarbonOxideTonnage,
  allowed: number | undefined,
): PathFigures {
  const tier = rateTierOf(facility);
  const increased = meetsIncreasedAmount(facility);
  const rate = typeof tier === "string" ? rateOf(tier, path) : 0;
  const keys = path === "utilization" ? UTILIZATION_KEYS : STORAGE_KEYS[path];
  const lines =
    path === "utilization" && facility.utilization
      ? utilizationLines(
          tons,
          allowed,
          facility.utilization.displacementFactor,
          rate,
          increased === true,
          facility.captured.total,
        )
      : storagePathLines(tons, allowed, rate, increased === true);
  const cells = tonCells(keys, lines);
  const rateKeys = path === "utilization" ? keys.slice(9) : keys.slice(6);
  const gap =
    (typeof tier === "object" ? tier.gap : undefined) ??
    facilityQualificationGap(facility) ??
    (tons.byAnother > 0 && !facility.contractingParties ? NO_CONTRACTING_PARTIES_GAP : undefined) ??
    (allowed !== undefined && (allowed < 0 || allowed > tons.byAnother || allowed > lines.d)
      ? EXCESS_ELECTED_TONS_GAP
      : undefined) ??
    ownPathCertificationGap(inputs, path, tons) ??
    cleanHydrogenOverlapGap(inputs, facility);
  if (gap !== undefined) {
    return {
      cells: { ...cells, ...gapCells(rateKeys, unsupported(gap)) },
      increased: unsupported(gap),
    };
  }
  // The rate and credit lines wait for the 75% answer of an electricity generating facility.
  if (waitsForCaptureDesign(facility)) return { cells, increased: undefined };
  const total = increased === undefined ? undefined : lines.increased;
  if (path !== "utilization") {
    return {
      cells: { ...cells, [keys[6]!]: rate, [keys[7]!]: lines.credit, [keys[8]!]: total },
      increased: total,
    };
  }
  const util = lines as ReturnType<typeof utilizationLines>;
  const [whole, decimals] = displacementBoxes(util.displacementFactor);
  return {
    cells: {
      ...cells,
      [keys[6]!]: whole,
      [keys[7]!]: decimals,
      [keys[8]!]: tonsText(util.displacedTons),
      [keys[9]!]: rateText(rate),
      [keys[10]!]: util.credit,
      [keys[11]!]: total,
    },
    increased: total,
  };
}

/* Lines 4 to 6: the credit before and after the tax-exempt bond reduction. */
function reductionCells(facility: CarbonOxideFacilityFactValue, increased: CellValue[]): Cells {
  const gap = increased.find((value): value is Unsupported => typeof value === "object");
  if (gap !== undefined) return gapCells([LINE_4, ...BOND_KEYS, LINE_6], gap);
  const line4 = creditBeforeReduction(...(increased as Array<number | undefined>));
  const financing = facility.financing;
  // "If you used proceeds of tax-exempt bonds to finance your facility, continue to line 5a; otherwise, enter the amount from line 4 on line 6".
  if (financing === undefined || line4 === undefined) return { [LINE_4]: line4, [LINE_6]: line4 };
  if (facility.placedInService < AFTER_2022_FROM) {
    return { [LINE_4]: line4, ...gapCells([...BOND_KEYS, LINE_6], unsupported(PRE_2023_BOND_GAP)) };
  }
  const bond = bondReduction(line4, financing.bondProceeds, financing.capitalAccountAdditions);
  return {
    [LINE_4]: line4,
    [BOND_KEYS[0]!]: ratioText(bond.ratio),
    [BOND_KEYS[1]!]: bond.line5b,
    [BOND_KEYS[2]!]: bond.line5c,
    [BOND_KEYS[3]!]: bond.line5d,
    [LINE_6]: line4 - bond.line5d,
  };
}

/* Part III lines 1a to 6 of a facility; line 6 is the facility's credit. */
export function facilityPartIII(
  inputs: ResolverInputs,
  key: string,
  facility: CarbonOxideFacilityFactValue,
): { cells: Cells; line6: CellValue } {
  const paths: Array<[CarbonOxidePath, CarbonOxideTonnage | undefined]> = [
    ["disposal", facility.disposal],
    ["injection", facility.injection],
    ["utilization", facility.utilization],
  ];
  const figured = paths.flatMap(([path, tons]) =>
    tons === undefined
      ? []
      : [pathCells(inputs, facility, path, tons, tonsAllowedToOthers(inputs, key, path))],
  );
  const page3: Cells = {};
  const page4: Cells = {};
  for (const { cells } of figured) {
    for (const [cellKey, value] of Object.entries(cells)) {
      if (cellKey.startsWith("3")) page4[cellKey] = value;
      else page3[cellKey] = value;
    }
  }
  const reduction = reductionCells(
    facility,
    figured.map((each) => each.increased),
  );
  return {
    cells: { ...withPrefix(PAGE_3, page3), ...withPrefix(PAGE_4, { ...page4, ...reduction }) },
    line6: reduction[LINE_6],
  };
}
