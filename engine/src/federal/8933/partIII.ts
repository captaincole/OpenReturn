/*
 * Part III of a facility's Form 8933, lines 1a to 6 (irs-8933-face-2025::sec::face-part-iii::b01
 * to face-part-iii-2::b02), from the facility fact, the Schedules E the
 * taxpayer made for it (lines 1e, 2e and 3e) and the rate table (rates.ts).
 */

import type {
  CarbonOxideFacilityFactValue,
  CarbonOxidePath,
  CarbonOxideTonnage,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import {
  gapCells,
  rateText,
  ratioText,
  tonsText,
  withPrefix,
  type Cells,
  type CellValue,
} from "./cells.js";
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
import { AFTER_2022_FROM, rateOf, rateTierOf } from "./rates.js";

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

/*
 * A qualified facility "captures not less than" 1,000 metric tons a year (a
 * DAC facility), 18,750 (an electricity generating facility) or 12,500 (any
 * other facility) (irs-8933-inst-2025::sec::how-to-figure-the-credit::b13).
 */
const CAPTURE_MINIMUM = { directAirCapture: 1000, electricityGenerating: 18750, other: 12500 };

/*
 * The gap of a facility that captured fewer tons than its minimum. Line 15's
 * aggregation of several facilities meets the threshold together
 * (irs-8933-face-2025::sec::face-part-i::b03), and line 25a's annualized
 * first-year amount stands for the year's capture (face-part-i::b05).
 */
function captureMinimumGap(facility: CarbonOxideFacilityFactValue): string | undefined {
  if (facility.industrial?.aggregated === true) return undefined;
  const minimum = facility.directAirCapture
    ? CAPTURE_MINIMUM.directAirCapture
    : facility.industrial?.electricityGenerating === true
      ? CAPTURE_MINIMUM.electricityGenerating
      : CAPTURE_MINIMUM.other;
  const captured = facility.annualizedCapture ?? facility.captured.total;
  if (captured >= minimum) return undefined;
  return `The facility captured ${captured} metric tons, fewer than the ${minimum} a qualified facility of its type captures during the tax year (irs-8933-inst-2025::sec::how-to-figure-the-credit::b13), so no credit is allowed unless the facility is aggregated with others (line 15) or its first-year amount is annualized (line 25a).`;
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
        )
      : storagePathLines(tons, allowed, rate, increased === true);
  const cells = tonCells(keys, lines);
  const rateKeys = path === "utilization" ? keys.slice(9) : keys.slice(6);
  const gap = typeof tier === "object" ? tier.gap : captureMinimumGap(facility);
  if (gap !== undefined) {
    return {
      cells: { ...cells, ...gapCells(rateKeys, unsupported(gap)) },
      increased: unsupported(gap),
    };
  }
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
      : [pathCells(facility, path, tons, tonsAllowedToOthers(inputs, key, path))],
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
