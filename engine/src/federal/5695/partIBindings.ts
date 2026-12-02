/* Form 5695 Part I, the residential clean energy credit (page 1). The arithmetic is in partI.ts. */

import type { FormSpec } from "../../defineForm.js";
import type { CleanEnergyPropertyFactValue, EnergyHomeAddress } from "../../facts/index.js";
import { sumWhenAllKnown } from "../../lineAmount.js";
import { numberOrBlank, sum, wholePart } from "../../money.js";
import { partILimitOf, type LimitInfo } from "./limits.js";
import {
  batteryAnswer,
  carryforwardTo2026,
  claimableKw,
  costTotal,
  FUEL_CELL_LIMIT_PER_KW,
  fuelCellAnswer,
  fuelCellCapacityWaits,
  fuelCellCostAllocated,
  homeOf,
  LINES_1_TO_4,
  partIHome,
  propertyOf,
  qualifiedBatteries,
  qualifiedFuelCells,
  thirtyPercent,
} from "./partI.js";
import type { Form5695 } from "./types.js";

type Info = LimitInfo;
type Bindings = FormSpec<Form5695, Info>["bindings"];

/* Line 10: "Kilowatt capacity of property on line 8", whole and tenths, half kW at a time. */
const TENTHS = 10;

const answerBox = (answer: boolean | undefined, yes: boolean) =>
  answer === undefined ? undefined : answer === yes;

/* Lines 1 through 5b hold an amount only with such property; the battery answer must be known. */
function hasLines1To5bProperty(info: Info): boolean {
  return (
    LINES_1_TO_4.some((kind) => propertyOf(info, kind).length > 0) ||
    propertyOf(info, "battery_storage").length > 0
  );
}

function line6a(info: Info): number | undefined {
  if (!hasLines1To5bProperty(info)) return undefined;
  if (propertyOf(info, "battery_storage").length > 0 && batteryAnswer(info) === undefined) {
    return undefined;
  }
  return sum(
    ...LINES_1_TO_4.map((kind) => costTotal(propertyOf(info, kind))),
    costTotal(qualifiedBatteries(info)),
  );
}

/* Line 8: each fuel cell's cost, or with joint occupants the share allocable to the taxpayer. */
function line8(info: Info): number | undefined {
  const cells = qualifiedFuelCells(info);
  if (cells.length === 0) return undefined;
  const joint = cells.some((cell) => cell.totalPaidByAllOccupants !== undefined);
  if (joint && fuelCellCapacityWaits(info)) return undefined;
  const allocated = (cell: CleanEnergyPropertyFactValue) =>
    fuelCellCostAllocated(cell.cost, cell.capacityKw ?? 0, cell.totalPaidByAllOccupants);
  return costTotal(cells.map((cell) => ({ ...cell, cost: allocated(cell) })));
}

/* Line 10's capacity: each fuel cell in half kW increments, blank while one has no capacity. */
function line10Kw(info: Info): number | undefined {
  const cells = qualifiedFuelCells(info);
  if (cells.length === 0 || fuelCellCapacityWaits(info)) return undefined;
  return sum(...cells.map((cell) => claimableKw(cell.capacityKw ?? 0)));
}

function line10(info: Info): number | undefined {
  const kw = line10Kw(info);
  return kw === undefined ? undefined : kw * FUEL_CELL_LIMIT_PER_KW;
}

function line11(info: Info): number | undefined {
  const line9 = line8(info);
  const limit = line10(info);
  if (line9 === undefined || limit === undefined) return undefined;
  return Math.min(thirtyPercent(line9), limit);
}

const carryforward = (info: Info) =>
  (info.cleanEnergyCarryforward ?? 0) > 0 ? info.cleanEnergyCarryforward : undefined;

/* Line 13: "Add lines 6b, 11, and 12"; a part the return has but that waits makes it wait. */
function line13(info: Info): number | undefined {
  const hasFuelCell = qualifiedFuelCells(info).length > 0;
  const has12 = carryforward(info) !== undefined;
  if (!hasLines1To5bProperty(info) && !hasFuelCell && !has12) return undefined;
  const line6b = line6a(info);
  const total = sumWhenAllKnown(
    hasLines1To5bProperty(info) ? (line6b === undefined ? undefined : thirtyPercent(line6b)) : 0,
    hasFuelCell ? line11(info) : 0,
    carryforward(info) ?? 0,
  );
  return typeof total === "number" ? total : undefined;
}

/* The fuel cell's main home (line 7b): the first one's stated home, else the home on the return. */
const fuelCellHome = (info: Info): EnergyHomeAddress | undefined => {
  const cells = qualifiedFuelCells(info);
  return cells.length === 0 ? undefined : homeOf(info, cells[0]?.home);
};

export const partIBindings: Bindings = {
  "0.header.home_address": (_, info) => partIHome(info)?.street,
  "0.header.apartment": (_, info) => partIHome(info)?.apt,
  "0.header.city": (_, info) => partIHome(info)?.city,
  "0.header.state": (_, info) => partIHome(info)?.state,
  "0.header.zip": (_, info) => partIHome(info)?.zip,

  "0.line.1": (_, info) => costTotal(propertyOf(info, "solar_electric")),
  "0.line.2": (_, info) => costTotal(propertyOf(info, "solar_water_heating")),
  "0.line.3": (_, info) => costTotal(propertyOf(info, "small_wind")),
  "0.line.4": (_, info) => costTotal(propertyOf(info, "geothermal_heat_pump")),
  "0.line.5a_yes": (_, info) => answerBox(batteryAnswer(info), true),
  "0.line.5a_no": (_, info) => answerBox(batteryAnswer(info), false),
  "0.line.5b": (_, info) => costTotal(qualifiedBatteries(info)),
  "0.line.6a": (_, info) => line6a(info),
  "0.line.6b": (form) => {
    const amount = numberOrBlank(form["0.line.6a"]);
    return amount === undefined ? undefined : thirtyPercent(amount);
  },

  "0.line.7a_yes": (_, info) => answerBox(fuelCellAnswer(info), true),
  "0.line.7a_no": (_, info) => answerBox(fuelCellAnswer(info), false),
  "0.line.7b_street": (_, info) => fuelCellHome(info)?.street,
  "0.line.7b_unit": (_, info) => fuelCellHome(info)?.apt,
  "0.line.7b_city": (_, info) => fuelCellHome(info)?.city,
  "0.line.7b_state": (_, info) => fuelCellHome(info)?.state,
  "0.line.7b_zip": (_, info) => fuelCellHome(info)?.zip,
  /*
   * "Joint occupants of a home who are claiming the credit for qualified fuel
   * cell property costs must check the box on line 7c and attach a statement"
   * (irs-5695-inst-2025::sec::lines-5a-and-5b::b02). The engine writes no
   * statement. Unchecked is blank. Checked whenever a joint occupant is
   * recorded, as line 32a (DECISIONS.md, 5695-1).
   */
  "0.line.7c": (_, info) =>
    qualifiedFuelCells(info).some((cell) => cell.totalPaidByAllOccupants !== undefined)
      ? true
      : undefined,
  "0.line.8": (_, info) => line8(info),
  "0.line.9": (form) => {
    const amount = numberOrBlank(form["0.line.8"]);
    return amount === undefined ? undefined : thirtyPercent(amount);
  },
  "0.line.10_whole_kw": (_, info) => {
    const kw = line10Kw(info);
    return kw === undefined ? undefined : wholePart(kw);
  },
  "0.line.10_decimal_kw": (_, info) => {
    const kw = line10Kw(info);
    return kw === undefined ? undefined : wholePart((kw - wholePart(kw)) * TENTHS);
  },
  "0.line.10_kw_result": (_, info) => line10(info),
  "0.line.11": (_, info) => line11(info),
  "0.line.12": (_, info) => carryforward(info),
  "0.line.13": (_, info) => line13(info),
  "0.line.14": (form, info) =>
    numberOrBlank(form["0.line.13"]) === undefined ? undefined : partILimitOf(form, info),
  "0.line.15": (form) => {
    const total = numberOrBlank(form["0.line.13"]);
    const limit = numberOrBlank(form["0.line.14"]);
    return total === undefined || limit === undefined ? undefined : Math.min(total, limit);
  },
  "0.line.16": (form) => {
    const total = numberOrBlank(form["0.line.13"]);
    const credit = numberOrBlank(form["0.line.15"]);
    return total === undefined || credit === undefined
      ? undefined
      : carryforwardTo2026(total, credit);
  },
};
