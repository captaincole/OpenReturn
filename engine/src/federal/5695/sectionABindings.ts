/* Form 5695 Part II, Section A (page 2): lines 17a through 20d. */

import {
  noBox,
  nth,
  sectionAItems,
  shadedQmidBoxes,
  yesBox,
  type Bindings,
  type Info,
} from "./formRows.js";
import { allocatedLimit, costOf, credit, hasSectionA, sectionAApplies, total } from "./partII.js";

/* Per-line limits (irs-5695-inst-2025::sec::section-b-residential-energy-property::b05). */
export const INSULATION_LIMIT = 1_200;
export const ONE_DOOR_LIMIT = 250;
export const ALL_DOORS_LIMIT = 500;
export const WINDOWS_LIMIT = 600;

const insulation = (info: Info) => sectionAItems(info, "insulation");
const doors = (info: Info) => sectionAItems(info, "exterior_door");
const windows = (info: Info) => sectionAItems(info, "window_skylight");

/* Line 19c: the most expensive door, its own $250 limit and its joint occupancy share. */
function line19c(info: Info): number | undefined {
  const first = doors(info).slice(0, 1);
  return allocatedLimit(credit(costOf(first), ONE_DOOR_LIMIT), first, ONE_DOOR_LIMIT);
}

/* Line 19h: "Add lines 19c and 19g. Do not enter more than $500", the doors' share with joint occupants. */
function line19h(info: Info, line19c: unknown, line19g: unknown): number | undefined {
  const value = total(
    typeof line19c === "number" ? line19c : undefined,
    typeof line19g === "number" ? line19g : undefined,
  );
  const capped = value === undefined ? undefined : Math.min(value, ALL_DOORS_LIMIT);
  return allocatedLimit(capped, doors(info), ALL_DOORS_LIMIT);
}

export const sectionABindings: Bindings = {
  "1.line.17a_yes": (_, i) => yesBox(hasSectionA, (info) => info.homeEnergyMainHomeInUs)(i),
  "1.line.17a_no": (_, i) => noBox(hasSectionA, (info) => info.homeEnergyMainHomeInUs)(i),
  "1.line.17b_yes": (_, i) => yesBox(hasSectionA, (info) => info.homeEnergyOriginalUser)(i),
  "1.line.17b_no": (_, i) => noBox(hasSectionA, (info) => info.homeEnergyOriginalUser)(i),
  "1.line.17c_yes": (_, i) => yesBox(hasSectionA, (info) => info.homeEnergyLastsFiveYears)(i),
  "1.line.17c_no": (_, i) => noBox(hasSectionA, (info) => info.homeEnergyLastsFiveYears)(i),
  // Line 17d uses the home address on the return.
  "1.line.17d_street": (_, i) => (sectionAApplies(i) ? i.homeAddressLine1 : undefined),
  "1.line.17d_unit": (_, i) => (sectionAApplies(i) ? i.homeAddressApt : undefined),
  "1.line.17d_city": (_, i) => (sectionAApplies(i) ? i.homeAddressCity : undefined),
  "1.line.17d_state": (_, i) => (sectionAApplies(i) ? i.homeAddressState : undefined),
  "1.line.17d_zip": (_, i) => (sectionAApplies(i) ? i.homeAddressZip : undefined),
  "1.line.17e_yes": (_, i) => yesBox(sectionAApplies, (info) => info.homeEnergyNewConstruction)(i),
  "1.line.17e_no": (_, i) => noBox(sectionAApplies, (info) => info.homeEnergyNewConstruction)(i),

  "1.line.18a": (_, i) => costOf(insulation(i)),
  "1.line.18b": (form, i) =>
    allocatedLimit(credit(form["1.line.18a"], INSULATION_LIMIT), insulation(i), INSULATION_LIMIT),

  "1.line.19a": (_, i) => costOf(doors(i).slice(0, 1)),
  "1.line.19b_mfr_id": (_, i) => doors(i)[0]?.qmid,
  "1.line.19b_mfr_id_ext": shadedQmidBoxes,
  "1.line.19c": (_, i) => line19c(i),
  "1.line.19d_i_mfr_id": nth(doors, 1).qmid,
  "1.line.19d_i_mfr_id_ext": shadedQmidBoxes,
  "1.line.19d_i_cost": nth(doors, 1).cost,
  "1.line.19d_ii_mfr_id": nth(doors, 2).qmid,
  "1.line.19d_ii_mfr_id_ext": shadedQmidBoxes,
  "1.line.19d_ii_cost": nth(doors, 2).cost,
  "1.line.19d": (_, i) => costOf(doors(i).slice(1, 3)),
  "1.line.19e": (_, i) => costOf(doors(i).slice(3)),
  "1.line.19f": (form) => total(form["1.line.19d"], form["1.line.19e"]),
  "1.line.19g": (form) => credit(form["1.line.19f"], Infinity),
  "1.line.19h": (form, i) => line19h(i, form["1.line.19c"], form["1.line.19g"]),

  "1.line.20a_i_mfr_id": nth(windows, 0).qmid,
  "1.line.20a_i_mfr_id_ext": shadedQmidBoxes,
  "1.line.20a_i_cost": nth(windows, 0).cost,
  "1.line.20a_ii_mfr_id": nth(windows, 1).qmid,
  "1.line.20a_ii_mfr_id_ext": shadedQmidBoxes,
  "1.line.20a_ii_cost": nth(windows, 1).cost,
  "1.line.20a_iii_mfr_id": nth(windows, 2).qmid,
  "1.line.20a_iii_mfr_id_ext": shadedQmidBoxes,
  "1.line.20a_iii_cost": nth(windows, 2).cost,
  "1.line.20a_iv_mfr_id": nth(windows, 3).qmid,
  "1.line.20a_iv_mfr_id_ext": shadedQmidBoxes,
  "1.line.20a_iv_cost": nth(windows, 3).cost,
  "1.line.20a": (_, i) => costOf(windows(i).slice(0, 4)),
  "1.line.20b": (_, i) => costOf(windows(i).slice(4)),
  "1.line.20c": (form) => total(form["1.line.20a"], form["1.line.20b"]),
  "1.line.20d": (form, i) =>
    allocatedLimit(credit(form["1.line.20c"], WINDOWS_LIMIT), windows(i), WINDOWS_LIMIT),
};
