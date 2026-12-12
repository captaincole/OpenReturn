/*
 * Parts II to V of Form 3468 (irs-3468-face-2025::sec::face-part-ii::b01 to
 * face-part-v-2::b03): each takes one property's investment and returns its
 * lines and its total, the amount Form 3800 Part III takes.
 */

import type {
  AdvancedEnergyInvestment,
  AdvancedManufacturingInvestment,
  CleanElectricityInvestment,
  CoalGasificationInvestment,
  FacilityCapacity,
  InvestmentCreditFacility,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import type { Unsupported } from "../../types.js";
import { yesNo } from "./cells.js";
import {
  answersLines7And8,
  baseRate,
  financingLines,
  FIRST_DAY_2026,
  INCREASED_RATE,
  LOW_INCOME_CAPACITY_LIMIT_KW,
  percentText,
  ratioText,
  storageBelowMinimumKwh,
  times,
  totalAcCapacityKw,
  WAITING,
  type Waiting,
} from "./lines.js";
import {
  answersBonuses,
  bonusLines,
  joined,
  lowIncomeBlock,
  rateAndProduct,
  type Lines,
} from "./sectionLines.js";

/* A part's lines and total; `gap` when the engine cannot figure the total (it reaches Form 3800 as a gap). */
export type PartResult = { lines: Lines; total: number; gap?: string } | Waiting;

/* Part II (face-part-ii::b01, ::b02): each qualified investment times its rate. */
export const COAL_GASIFICATION_RATES: ReadonlyArray<
  [key: keyof CoalGasificationInvestment, basis: string, credit: string, rate: number]
> = [
  ["integratedGasification", "1a", "1b", 0.2],
  ["advancedCoal", "2a", "2b", 0.15],
  ["advancedCoalSequestration", "3a", "3b", 0.3],
  ["gasificationSequestration", "4a", "4b", 0.3],
  ["otherGasification", "5a", "5b", 0.2],
];

export function coalGasificationLines(investment: CoalGasificationInvestment): PartResult {
  const lines: Lines = {};
  const credits: number[] = [];
  for (const [key, basisLine, creditLine, rate] of COAL_GASIFICATION_RATES) {
    const basis = investment[key];
    if (basis === undefined) continue;
    lines[basisLine] = basis;
    lines[creditLine] = times(basis, rate);
    credits.push(times(basis, rate));
  }
  lines["7"] = sum(...credits);
  return { lines, total: sum(...credits) };
}

/*
 * Part III line 1b: "If you met the PWA requirements described in Part I, lines
 * 7 and 8 ... then enter 30%. Otherwise, enter 6%" (irs-3468-inst-2025::sec::line-1b::b01);
 * line 1f, the originating entity's EIN, only when it differs from line 3b(ii) (line-1f::b01).
 */
export const ADVANCED_ENERGY_BASE_RATE = 0.06;

export function advancedEnergyLines(
  investment: AdvancedEnergyInvestment,
  facility: InvestmentCreditFacility,
  passThroughEin: string | undefined,
): PartResult {
  if (facility.prevailingWage === undefined) return WAITING;
  const rate = facility.prevailingWage === "yes_48c" ? INCREASED_RATE : ADVANCED_ENERGY_BASE_RATE;
  const line1c = times(investment.qualifiedInvestment, rate);
  const ein = passThroughEin !== facility.owner?.tin ? passThroughEin : undefined;
  const lines: Lines = {
    "1a": investment.qualifiedInvestment,
    "1b": percentText(rate),
    "1c": line1c,
    "1d": investment.allocationControlNumber,
    ...yesNo("1e_energy_community_tract", investment.energyCommunityCensusTract),
    "1f": ein,
    "3": line1c,
  };
  return { lines, total: line1c };
}

/* Part IV line 1c: 25% for property placed in service before 2026, else 35% (irs-3468-inst-2025::sec::line-1c::b01). */
export const MANUFACTURING_RATE_BEFORE_2026 = 0.25;
export const MANUFACTURING_RATE = 0.35;

export function advancedManufacturingLines(
  investment: AdvancedManufacturingInvestment,
  facility: InvestmentCreditFacility,
): PartResult {
  const rate =
    facility.placedInService < FIRST_DAY_2026 ? MANUFACTURING_RATE_BEFORE_2026 : MANUFACTURING_RATE;
  const line1c = times(investment.basis, rate);
  const box =
    investment.facility === "semiconductor"
      ? "1a_semiconductor_manufacturing_facility"
      : "1a_semiconductor_equipment_facility";
  return {
    lines: { [box]: true, "1b": investment.basis, "1c": line1c, "3": line1c },
    total: line1c,
  };
}

/* IRC § 48E(j) / 2025 Instructions for Form 3468 Part V line 1b: flat 30% fuel cell rate requires construction after 2026. */
export const FUEL_CELL_48E_CUTOFF = "2026-12-31";

const DC_OTHER_LOW_INCOME_GAP =
  "Part V Section A low-income communities bonus requires maximum net output under 5 MW ac (IRC § 48E(h)(2)(A)(ii); 26 CFR § 1.48E(h)-1(b)(1)(ii)): the 'other' facility states DC capacity only, so AC output cannot be verified against the 5 MW ac cap.";

const makeGap = (reason: string): Unsupported => ({ ok: false, reason, unsupported: true });

/* Sum of all stated Part I line 12a(i), 12b, and 12c(ii) capacities, or undefined when none is stated. */
function totalStatedCapacityKw(capacity: FacilityCapacity | undefined): number | undefined {
  if (capacity === undefined) return undefined;
  const values: number[] = [];
  if (capacity.solar !== undefined) values.push(capacity.solar.dcKw);
  if (capacity.windAcKw !== undefined) values.push(capacity.windAcKw);
  if (capacity.other !== undefined) values.push(capacity.other.kw);
  if (values.length === 0) return undefined;
  return values.reduce((total, value) => total + value, 0);
}

/*
 * DECISION (2026-12-11, by the author, 3468-1): a facility claimed as
 * qualified fuel cell property whose construction began before 2027 gets 0%
 * and $0 on Section A, not the general rates.
 * - Line 1b: fuel cell property "is a qualified facility if the qualified fuel
 *   cell property is used for the generation of electricity, and construction
 *   begins after 2026. Enter 30%" (irs-3468-inst-2025::sec::line-1b-3::b01, ::b02).
 * - Part V: a qualified facility is one whose "anticipated greenhouse
 *   emissions rate ... is not greater than zero"
 *   (irs-3468-inst-2025::sec::part-v-clean-electricity-investment::b02).
 * The fuelCell answer claims the first rule, which no 2025 facility meets; a
 * fuel cell that meets the second is stated as an ordinary facility.
 */
function fuelCellLines(basis: number, facility: InvestmentCreditFacility) {
  if (facility.constructionBegan <= FUEL_CELL_48E_CUTOFF) {
    return { lines: { "1a": basis, "1b": "0", "1c": 0, "2": 0 }, amount: 0 };
  }
  // "Enter 30% ... no other increases or adjustments are allowed" (line-1b-3::b02).
  const base = rateAndProduct(basis, INCREASED_RATE, "1b", "1c");
  return { lines: { "1a": basis, ...base.lines, "2": base.amount }, amount: base.amount };
}

/* Part V Section A, lines 1a to 2. */
function facilityLines(
  basis: number,
  investment: CleanElectricityInvestment,
  facility: InvestmentCreditFacility,
): { lines: Lines; amount: number; gap?: string } | Waiting {
  if (investment.fuelCell === true) return fuelCellLines(basis, facility);
  const capacity = facility.capacity;
  const kw = totalStatedCapacityKw(capacity);
  const acKw = totalAcCapacityKw(capacity);
  const hasLowIncomeAllocation = facility.lowIncome !== undefined && facility.lowIncome !== "no";
  if (
    hasLowIncomeAllocation &&
    capacity?.other?.current === "dc" &&
    (acKw === undefined || acKw < LOW_INCOME_CAPACITY_LIMIT_KW)
  ) {
    const gap = makeGap(DC_OTHER_LOW_INCOME_GAP);
    return {
      lines: { "1a": basis, "1h": gap, "1n": gap, "2": gap },
      amount: 0,
      gap: DC_OTHER_LOW_INCOME_GAP,
    };
  }
  const lowIncome = lowIncomeBlock(basis, facility, { kw, acKw }, investment.allocatedCapacityKw, [
    "1h",
    "1i",
    "1j",
    "1k",
    "1l",
    "1m",
    "1n",
  ]);
  if (lowIncome === WAITING) return WAITING;
  const base = rateAndProduct(basis, baseRate(facility), "1b", "1c");
  const bonus = bonusLines(basis, facility, ["1d", "1e", "1f", "1g"]);
  const result = joined([base, bonus, lowIncome], "2");
  return { lines: { "1a": basis, ...result.lines }, amount: result.total };
}

/* Section B (face-part-v-2::b01): the storage technology's rate and bonuses; line 4 adds them. */
function storageLines(basis: number, facility: InvestmentCreditFacility) {
  if (storageBelowMinimumKwh(facility)) {
    return { lines: { "3a": basis, "3b": "0", "3c": 0, "4": 0 }, amount: 0 };
  }
  const base = rateAndProduct(basis, baseRate(facility), "3b", "3c");
  const result = joined([base, bonusLines(basis, facility, ["3d", "3e", "3f", "3g"])], "4");
  return { lines: { "3a": basis, ...result.lines }, amount: result.total };
}

/*
 * Part V (face-part-v::b01 to face-part-v-2::b03): sections A and B, line 5,
 * the financing reduction (6a to 7), and line 8, which is line 7 for an
 * individual: the elective payment phaseout is for applicable entities (line-8::b01).
 */
export function cleanElectricityLines(
  investment: CleanElectricityInvestment,
  facility: InvestmentCreditFacility,
): PartResult {
  if (!answersLines7And8(facility) || !answersBonuses(facility)) return WAITING;
  const lines: Lines = {};
  const amounts: number[] = [];
  let gapReason: string | undefined;
  if (investment.facilityBasis !== undefined) {
    const sectionA = facilityLines(investment.facilityBasis, investment, facility);
    if (sectionA === WAITING) return WAITING;
    Object.assign(lines, sectionA.lines);
    amounts.push(sectionA.amount);
    if (sectionA.gap !== undefined) gapReason = sectionA.gap;
  }
  if (investment.storageBasis !== undefined) {
    const sectionB = storageLines(investment.storageBasis, facility);
    Object.assign(lines, sectionB.lines);
    amounts.push(sectionB.amount);
  }
  if (gapReason !== undefined) {
    const gap = makeGap(gapReason);
    Object.assign(lines, { "5": gap, "7": gap, "8": gap, "11": gap });
    return { lines, total: 0, gap: gapReason };
  }
  const line5 = sum(...amounts);
  let line7 = line5;
  /*
   * DECISION (2026-11-27, by the author): the line 6a numerator is the
   * proceeds of tax-exempt obligations only, the amount the financing fact states.
   * - The form: "all proceeds of subsidized energy financing or private activity
   *   bonds used to finance the qualified facility" (irs-3468-face-2025::sec::face-part-v-2::b02).
   * - The instructions: "proceeds of an issue of any obligations the interest
   *   on which is exempt from tax under section 103"
   *   (irs-3468-inst-2025::sec::section-c-totals-credit-reduction-for::b01).
   * The form's instructions decide how its line is filled, and section 48E(d)(2)
   * applies the rule of section 45(b)(3), whose numerator is the same.
   */
  if (investment.financing !== undefined) {
    const { proceeds, capitalAccountAdditions } = investment.financing;
    const reduced = financingLines(line5, proceeds, capitalAccountAdditions);
    Object.assign(lines, {
      "6a": ratioText(reduced.ratio),
      "6b": reduced.byRatio,
      "6c": reduced.byCap,
      "6d": reduced.reduction,
      "6e": reduced.reduced,
    });
    line7 = reduced.reduced;
  }
  Object.assign(lines, { "5": line5, "7": line7, "8": line7, "11": line7 });
  return { lines, total: line7 };
}
