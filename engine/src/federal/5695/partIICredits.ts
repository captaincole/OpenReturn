/*
 * Form 5695 Part II's credit lines as functions of the FilingInfo alone, so
 * line 30 can figure the other main home's amount (mainHomes.ts). The bindings
 * of these lines call the same functions.
 */

import { auditItems, sectionAItems, sectionBItems, type Info } from "./formRows.js";
import { separateMainHomes, SPOUSE_HOME_COPY } from "./mainHomes.js";
import { allocatedLimit, costOf, credit, enablingQualifies, total } from "./partII.js";
import { line28, line29h } from "./sectionBTotals.js";

/* Per-line limits (irs-5695-inst-2025::sec::section-b-residential-energy-property::b05). */
export const INSULATION_LIMIT = 1_200;
export const ONE_DOOR_LIMIT = 250;
export const ALL_DOORS_LIMIT = 500;
export const WINDOWS_LIMIT = 600;
export const ITEM_LIMIT = 600;
export const AUDIT_LIMIT = 150;

export const insulation = (info: Info) => sectionAItems(info, "insulation");
export const doors = (info: Info) => sectionAItems(info, "exterior_door");
export const windows = (info: Info) => sectionAItems(info, "window_skylight");
export const airConditioners = (info: Info) => sectionBItems(info, "central_air_conditioner");
export const waterHeaters = (info: Info) => sectionBItems(info, "water_heater");
export const furnaces = (info: Info) => sectionBItems(info, "furnace_boiler");
export const enabling = (info: Info) =>
  enablingQualifies(info) ? sectionBItems(info, "enabling_property") : [];
const heatPumps = (info: Info) => sectionBItems(info, "heat_pump");
const heatPumpWaterHeaters = (info: Info) => sectionBItems(info, "heat_pump_water_heater");
const biomass = (info: Info) => sectionBItems(info, "biomass_stove_boiler");

/* A line group's credit: 30%, its limit, and the joint occupants' share. */
const lineCredit = (items: ReturnType<typeof sectionBItems>, cap: number) =>
  allocatedLimit(credit(costOf(items), cap), items, cap);

export const line18b = (info: Info) => lineCredit(insulation(info), INSULATION_LIMIT);

/* Line 19c: the most expensive door, its own $250 limit and its joint occupancy share. */
export const line19c = (info: Info) => lineCredit(doors(info).slice(0, 1), ONE_DOOR_LIMIT);

/* Line 19f: lines 19d (the next two doors) and 19e (all other doors). */
export const line19f = (info: Info) =>
  total(costOf(doors(info).slice(1, 3)), costOf(doors(info).slice(3)));

/* Line 19h: "Add lines 19c and 19g. Do not enter more than $500", the doors' share with joint occupants. */
export function line19h(info: Info): number | undefined {
  const value = total(line19c(info), credit(line19f(info), Infinity));
  const capped = value === undefined ? undefined : Math.min(value, ALL_DOORS_LIMIT);
  return allocatedLimit(capped, doors(info), ALL_DOORS_LIMIT);
}

/* Line 20c: lines 20a (the four most expensive) and 20b (all others). */
export const line20c = (info: Info) =>
  total(costOf(windows(info).slice(0, 4)), costOf(windows(info).slice(4)));

export const line20d = (info: Info) =>
  allocatedLimit(credit(line20c(info), WINDOWS_LIMIT), windows(info), WINDOWS_LIMIT);
export const line22d = (info: Info) => lineCredit(airConditioners(info), ITEM_LIMIT);
export const line23d = (info: Info) => lineCredit(waterHeaters(info), ITEM_LIMIT);
export const line24d = (info: Info) => lineCredit(furnaces(info), ITEM_LIMIT);
export const line25e = (info: Info) => lineCredit(enabling(info), ITEM_LIMIT);
export const line26c = (info: Info) => lineCredit(auditItems(info), AUDIT_LIMIT);

/* Line 27: "Add lines 18b, 19h, 20d, 22d, 23d, 24d, 25e, and 26c". */
export const line27 = (info: Info) =>
  total(
    line18b(info),
    line19h(info),
    line20d(info),
    line22d(info),
    line23d(info),
    line24d(info),
    line25e(info),
    line26c(info),
  );

/* Line 29g: lines 29a through 29f, each the most expensive item or all others. */
export const line29g = (info: Info) =>
  total(
    ...[heatPumps(info), heatPumpWaterHeaters(info), biomass(info)].flatMap((items) => [
      costOf(items.slice(0, 1)),
      costOf(items.slice(1)),
    ]),
  );

/* Line 30 of one main home's copy: lines 28 and 29h. */
const ownLine30 = (info: Info) => total(line28(line27(info), info), line29h(line29g(info), info));

/*
 * Line 30. With separate main homes, the taxpayer's copy enters "the combined
 * amount" of both copies' line 30 (irs-5695-inst-2025::sec::section-b-residential-energy-property::b03).
 */
export function line30(info: Info): number | undefined {
  const own = ownLine30(info);
  if (!separateMainHomes(info) || info.form5695Copy === SPOUSE_HOME_COPY) return own;
  return total(own, ownLine30({ ...info, form5695Copy: SPOUSE_HOME_COPY }));
}
