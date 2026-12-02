/* Form 5695 Part II, Section B (pages 3 and 4): lines 21a through 32b. */

import type { EnergyHomeAddress, EnergyItemKind } from "../../facts/index.js";
import { unsupported } from "../../types.js";
import {
  auditItems,
  noBox,
  nth,
  sectionBItems,
  shadedQmidBoxes,
  yesBox,
  type Bindings,
  type Info,
} from "./formRows.js";
import {
  allocatedLimit,
  costOf,
  credit,
  enablingQualifies,
  hasEnablingProperty,
  hasSectionB,
  sectionBHomes,
  sectionBQualifies,
  total,
} from "./partII.js";
import { line28, line29h, line31 } from "./sectionBTotals.js";

/* Per-line limits (irs-5695-inst-2025::sec::section-b-residential-energy-property::b05). */
export const ITEM_LIMIT = 600;
export const AUDIT_LIMIT = 150;

/* Line 25b's codes (irs-5695-inst-2025::sec::line-25b::b01, b02), in the list's order. */
export const ENABLED_PROPERTY_CODES: ReadonlyArray<[EnergyItemKind, string]> = [
  ["window_skylight", "A"],
  ["central_air_conditioner", "B"],
  ["water_heater", "C"],
  ["furnace_boiler", "D"],
  ["heat_pump", "E"],
  ["heat_pump_water_heater", "F"],
  ["biomass_stove_boiler", "G"],
];

/* Line 25d has two rows of QMID boxes. */
const LINE_25D_ROWS = 2;

const airConditioners = (info: Info) => sectionBItems(info, "central_air_conditioner");
const waterHeaters = (info: Info) => sectionBItems(info, "water_heater");
const furnaces = (info: Info) => sectionBItems(info, "furnace_boiler");
const enabling = (info: Info) =>
  enablingQualifies(info) ? sectionBItems(info, "enabling_property") : [];

/* Line 25b: the codes of the property the enabling property serves, A to G, each once. */
export function enabledCodes(info: Info): string[] {
  const kinds = new Set(enabling(info).flatMap((item) => item.enables ?? []));
  return ENABLED_PROPERTY_CODES.filter(([kind]) => kinds.has(kind)).map(([, code]) => code);
}

/* A line group's credit: 30%, its limit, and the joint occupants' share. */
const lineCredit = (items: ReturnType<typeof sectionBItems>, cap: number) =>
  allocatedLimit(credit(costOf(items), cap), items, cap);

const home = (index: number, part: keyof EnergyHomeAddress) => (_: unknown, info: Info) =>
  sectionBHomes(info)[index]?.[part];

/* Line 21c has four rows: a fifth home has no row and the instructions give no statement for it. */
const TOO_MANY_HOMES = "Line 21c has four rows; Section B property at a fifth home is not modeled.";
const lastHome = (part: keyof EnergyHomeAddress) => (_: unknown, info: Info) =>
  sectionBHomes(info).length > 4 ? unsupported(TOO_MANY_HOMES) : sectionBHomes(info)[3]?.[part];

const homeRow = (row: 1 | 2 | 3) => ({
  [`2.line.21c_home${row}_street`]: home(row - 1, "street"),
  [`2.line.21c_home${row}_unit`]: home(row - 1, "apt"),
  [`2.line.21c_home${row}_city`]: home(row - 1, "city"),
  [`2.line.21c_home${row}_state`]: home(row - 1, "state"),
  [`2.line.21c_home${row}_zip`]: home(row - 1, "zip"),
});

const code = (index: number) => (_: unknown, info: Info) => enabledCodes(info)[index];

/* Line 26a: shown with Section B property; Yes when an audit of the main home in the United States counts. */
const auditBox = (info: Info) => sectionBQualifies(info) || auditItems(info).length > 0;

export const sectionBBindings: Bindings = {
  "2.line.21a_yes": (_, i) => yesBox(hasSectionB, (info) => info.homeEnergyMainHomeInUs)(i),
  "2.line.21a_no": (_, i) => noBox(hasSectionB, (info) => info.homeEnergyMainHomeInUs)(i),
  "2.line.21b_yes": (_, i) => yesBox(hasSectionB, (info) => info.homeEnergyOriginalUser)(i),
  "2.line.21b_no": (_, i) => noBox(hasSectionB, (info) => info.homeEnergyOriginalUser)(i),
  ...homeRow(1),
  ...homeRow(2),
  ...homeRow(3),
  "2.line.21c_home4_street": lastHome("street"),
  "2.line.21c_home4_unit": lastHome("apt"),
  "2.line.21c_home4_city": lastHome("city"),
  "2.line.21c_home4_state": lastHome("state"),
  "2.line.21c_home4_zip": lastHome("zip"),

  "2.line.22a": (_, i) => costOf(airConditioners(i).slice(0, 1)),
  "2.line.22a_mfr_id": (_, i) => airConditioners(i)[0]?.qmid,
  "2.line.22a_mfr_id_ext": shadedQmidBoxes,
  "2.line.22b": (_, i) => costOf(airConditioners(i).slice(1)),
  "2.line.22c": (form) => total(form["2.line.22a"], form["2.line.22b"]),
  "2.line.22d": (_, i) => lineCredit(airConditioners(i), ITEM_LIMIT),

  "2.line.23a_i_mfr_id": nth(waterHeaters, 0).qmid,
  "2.line.23a_i_mfr_id_ext": shadedQmidBoxes,
  "2.line.23a_i_cost": nth(waterHeaters, 0).cost,
  "2.line.23a_ii_mfr_id": nth(waterHeaters, 1).qmid,
  "2.line.23a_ii_mfr_id_ext": shadedQmidBoxes,
  "2.line.23a_ii_cost": nth(waterHeaters, 1).cost,
  "2.line.23a": (_, i) => costOf(waterHeaters(i).slice(0, 2)),
  "2.line.23b": (_, i) => costOf(waterHeaters(i).slice(2)),
  "2.line.23c": (form) => total(form["2.line.23a"], form["2.line.23b"]),
  "2.line.23d": (_, i) => lineCredit(waterHeaters(i), ITEM_LIMIT),

  "2.line.24a": (_, i) => costOf(furnaces(i).slice(0, 1)),
  "2.line.24a_mfr_id": (_, i) => furnaces(i)[0]?.qmid,
  "2.line.24a_mfr_id_ext": shadedQmidBoxes,
  "2.line.24b": (_, i) => costOf(furnaces(i).slice(1)),
  "2.line.24c": (form) => total(form["2.line.24a"], form["2.line.24b"]),
  "2.line.24d": (_, i) => lineCredit(furnaces(i), ITEM_LIMIT),

  /* Line 25a, the stated answer, with enabling property; No with none (the form's Skip). */
  "2.line.25a_yes": (_, i) =>
    sectionBQualifies(i) && hasEnablingProperty(i) ? i.homeEnergyEnablingBothIn2025 : undefined,
  "2.line.25a_no": (_, i) => {
    if (!sectionBQualifies(i)) return undefined;
    if (!hasEnablingProperty(i)) return true;
    const answer = i.homeEnergyEnablingBothIn2025;
    return answer === undefined ? undefined : !answer;
  },
  "2.line.25b_code_1": code(0),
  "2.line.25b_code_2": code(1),
  "2.line.25b_code_3": code(2),
  "2.line.25b_code_4": code(3),
  "2.line.25b_code_5": code(4),
  "2.line.25b_code_6": code(5),
  "2.line.25b_code_7": code(6),
  "2.line.25c": (_, i) => costOf(enabling(i)),
  "2.line.25d_i_mfr_id": nth(enabling, 0).qmid,
  "2.line.25d_ii_mfr_id": (form, i) =>
    enabling(i).length > LINE_25D_ROWS
      ? unsupported("Line 25d has two QMID rows; a third enabling property item has no box.")
      : nth(enabling, 1).qmid(form, i),
  "2.line.25e": (_, i) => lineCredit(enabling(i), ITEM_LIMIT),

  // Line 26a is inferred from the invoices, not asked.
  "3.line.26a_yes": (_, i) => (auditBox(i) ? auditItems(i).length > 0 : undefined),
  "3.line.26a_no": (_, i) => (auditBox(i) ? auditItems(i).length === 0 : undefined),
  "3.line.26b": (_, i) => costOf(auditItems(i)),
  "3.line.26c": (_, i) => lineCredit(auditItems(i), AUDIT_LIMIT),

  "3.line.27": (form) =>
    total(
      form["1.line.18b"],
      form["1.line.19h"],
      form["1.line.20d"],
      form["2.line.22d"],
      form["2.line.23d"],
      form["2.line.24d"],
      form["2.line.25e"],
      form["3.line.26c"],
    ),
  "3.line.28": (form, i) => line28(form["3.line.27"], i),

  "3.line.29a": (_, i) => costOf(sectionBItems(i, "heat_pump").slice(0, 1)),
  "3.line.29a_mfr_id": (_, i) => sectionBItems(i, "heat_pump")[0]?.qmid,
  "3.line.29a_mfr_id_ext": shadedQmidBoxes,
  "3.line.29b": (_, i) => costOf(sectionBItems(i, "heat_pump").slice(1)),
  "3.line.29c": (_, i) => costOf(sectionBItems(i, "heat_pump_water_heater").slice(0, 1)),
  "3.line.29c_mfr_id": (_, i) => sectionBItems(i, "heat_pump_water_heater")[0]?.qmid,
  "3.line.29c_mfr_id_ext": shadedQmidBoxes,
  "3.line.29d": (_, i) => costOf(sectionBItems(i, "heat_pump_water_heater").slice(1)),
  "3.line.29e": (_, i) => costOf(sectionBItems(i, "biomass_stove_boiler").slice(0, 1)),
  "3.line.29e_mfr_id": (_, i) => sectionBItems(i, "biomass_stove_boiler")[0]?.qmid,
  "3.line.29e_mfr_id_ext": shadedQmidBoxes,
  "3.line.29f": (_, i) => costOf(sectionBItems(i, "biomass_stove_boiler").slice(1)),
  "3.line.29g": (form) =>
    total(
      form["3.line.29a"],
      form["3.line.29b"],
      form["3.line.29c"],
      form["3.line.29d"],
      form["3.line.29e"],
      form["3.line.29f"],
    ),
  "3.line.29h": (form, i) => line29h(form["3.line.29g"], i),
  "3.line.30": (form) => total(form["3.line.28"], form["3.line.29h"]),
  "3.line.31": (form) => line31(form),
  "3.line.32": (form) =>
    form["3.line.30"] === undefined || form["3.line.31"] === undefined
      ? undefined
      : Math.min(form["3.line.30"], form["3.line.31"]),
};
