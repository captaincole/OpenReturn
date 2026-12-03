/*
 * A made-up taxpayer (README.md): every name, address, QMID and amount is
 * invented. The invoices are the boxes as an invoice would print them; the
 * Part I property and the 2024 carryforward are her stated answers.
 */

import {
  CLEAN_ENERGY_CARRYFORWARD_KEY,
  HOME_ENERGY_KEYS,
  makeCleanEnergyPropertyFactKey,
  makeEnergyInvoiceFactKey,
  makeW2FactKey,
  type CleanEnergyPropertyFactValue,
  type EnergyHomeAddress,
  type EnergyInvoiceFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const BARMELLIN_USER_ID = "barmellin-integration";
export const BARMELLIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: BARMELLIN_USER_ID,
  taxYear: BARMELLIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const BARMELLIN = {
  firstName: "Barmellin",
  lastName: "Quillfeather",
  ssn: "400-00-5695",
  street: "2208 Sagebrush Ridge Road",
  city: "Reno",
  state: "NV",
  zip: "89511",
};

const address = {
  line1: BARMELLIN.street,
  city: BARMELLIN.city,
  state: BARMELLIN.state,
  zip: BARMELLIN.zip,
};

/* Her other homes, each used as a residence in 2025. */
export const CABIN: EnergyHomeAddress = {
  street: "41 Juniper Hollow Lane",
  city: "Incline Village",
  state: "NV",
  zip: "89451",
};
export const COTTAGE: EnergyHomeAddress = {
  street: "9 Heron Point Drive",
  apt: "B",
  city: "Coeur d'Alene",
  state: "ID",
  zip: "83814",
};
export const CASITA: EnergyHomeAddress = {
  street: "1577 Ocotillo Way",
  city: "Tucson",
  state: "AZ",
  zip: "85718",
};

// W-2 from Sierra Basin Water Authority (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Sierra Basin Water Authority",
  employerEin: "00-0005695",
  employerAddress: { line1: "600 Truckee River Plaza", city: "Reno", state: "NV", zip: "89501" },
  employee: {
    firstName: BARMELLIN.firstName,
    lastName: BARMELLIN.lastName,
    ssn: BARMELLIN.ssn,
    address,
  },
  box1: 95000,
  box2: 11200,
  box3: 95000,
  box4: 5890,
  box5: 95000,
  box6: 1377.5,
};

// Main home, Reno: the building envelope (Section A; product cost only, no labor).
const envelope: EnergyInvoiceFactValue = {
  vendorName: "High Desert Windows and Doors",
  invoiceNumber: "HDW-25-3310",
  invoiceDate: "05/16/2025",
  items: [
    { kind: "insulation", description: "Attic and wall insulation", cost: 2000 },
    { kind: "exterior_door", description: "Front entry door", qmid: "D4R1", cost: 1150 },
    { kind: "exterior_door", description: "Patio door", qmid: "D4R2", cost: 900 },
    { kind: "exterior_door", description: "Garage entry door", qmid: "D4R3", cost: 640 },
    { kind: "exterior_door", description: "Side door", qmid: "D4R4", cost: 520 },
    { kind: "window_skylight", description: "Great room window", qmid: "W7N1", cost: 780 },
    { kind: "window_skylight", description: "Kitchen window", qmid: "W7N2", cost: 610 },
    { kind: "window_skylight", description: "Bedroom window", qmid: "W7N3", cost: 455 },
    { kind: "window_skylight", description: "Bath skylight", qmid: "W7N4", cost: 430 },
    { kind: "window_skylight", description: "Hall window", qmid: "W7N5", cost: 325 },
  ],
};

/*
 * Main home, Reno: heat pumps and the panel that serves them (Section B; with
 * labor). Her housemate Talmanes paid $6,000 of the $12,000 heat pump.
 */
const mechanical: EnergyInvoiceFactValue = {
  vendorName: "Washoe Valley Heating and Air",
  invoiceNumber: "WVH-8842",
  invoiceDate: "08/22/2025",
  items: [
    { kind: "central_air_conditioner", description: "Upstairs AC", qmid: "C2A1", cost: 3400 },
    { kind: "central_air_conditioner", description: "Studio AC", qmid: "C2A2", cost: 1600 },
    {
      kind: "heat_pump",
      description: "Whole-house heat pump",
      qmid: "P9H1",
      cost: 6000,
      totalPaidByAllOccupants: 12000,
    },
    { kind: "heat_pump_water_heater", description: "Garage HPWH", qmid: "P9W1", cost: 3800 },
    {
      kind: "enabling_property",
      description: "200-amp panelboard",
      qmid: "E5P1",
      cost: 1700,
      enables: ["heat_pump", "heat_pump_water_heater"],
    },
    {
      kind: "enabling_property",
      description: "Branch circuit for the HPWH",
      qmid: "E5P2",
      cost: 450,
      enables: ["heat_pump_water_heater"],
    },
  ],
};

// Main home, Reno: the energy audit before the work.
const audit: EnergyInvoiceFactValue = {
  vendorName: "Great Basin Home Energy Audits",
  invoiceNumber: "GBA-117",
  invoiceDate: "03/04/2025",
  items: [{ kind: "home_energy_audit", description: "Home energy audit", cost: 400 }],
};

// The Incline Village cabin: a furnace, a gas water heater and a biomass stove.
const cabin: EnergyInvoiceFactValue = {
  vendorName: "Tahoe Hearth and Furnace",
  invoiceNumber: "THF-2025-061",
  invoiceDate: "10/02/2025",
  home: CABIN,
  items: [
    { kind: "furnace_boiler", description: "Gas furnace", qmid: "F3G1", cost: 2900 },
    { kind: "water_heater", description: "Gas water heater", qmid: "G8T1", cost: 1450 },
    { kind: "biomass_stove_boiler", description: "Pellet stove", qmid: "B6S1", cost: 4000 },
  ],
};

// The Coeur d'Alene cottage: a second furnace, two water heaters, a second heat pump.
const cottage: EnergyInvoiceFactValue = {
  vendorName: "Lakeside Mechanical",
  invoiceNumber: "LM-4471",
  invoiceDate: "06/11/2025",
  home: COTTAGE,
  items: [
    { kind: "furnace_boiler", description: "Hot water boiler", qmid: "F3G2", cost: 2100 },
    { kind: "water_heater", description: "Propane water heater", qmid: "G8T2", cost: 1300 },
    { kind: "water_heater", description: "Oil water heater", qmid: "G8T3", cost: 1100 },
    { kind: "heat_pump", description: "Ductless heat pump", qmid: "P9H2", cost: 2500 },
  ],
};

// The Tucson casita: a second heat pump water heater and a second biomass stove.
const casita: EnergyInvoiceFactValue = {
  vendorName: "Sonoran Comfort Systems",
  invoiceNumber: "SCS-90210",
  invoiceDate: "11/18/2025",
  home: CASITA,
  items: [
    { kind: "heat_pump_water_heater", description: "Casita HPWH", qmid: "P9W2", cost: 2200 },
    { kind: "biomass_stove_boiler", description: "Wood stove", qmid: "B6S2", cost: 1500 },
  ],
};

const property = (slug: string, value: CleanEnergyPropertyFactValue, note: string) =>
  fact("home_energy", makeCleanEnergyPropertyFactKey(slug), value, note);

const invoice = (slug: string, value: EnergyInvoiceFactValue) =>
  fact("home_energy", makeEnergyInvoiceFactKey(slug), value, `Invoice from ${value.vendorName}.`);

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: BARMELLIN_USER_ID, taxYear: BARMELLIN_TAX_YEAR, suffix, value });

const verbal = "Verbal, 2026-11-29";

export const barmellinFacts: TaxFactRow[] = [
  idFact("name.first", BARMELLIN.firstName),
  idFact("name.last", BARMELLIN.lastName),
  idFact("ssn", BARMELLIN.ssn),
  idFact("dob", "07/19/1979"),
  idFact("address.street", BARMELLIN.street),
  idFact("address.city", BARMELLIN.city),
  idFact("address.state", BARMELLIN.state),
  idFact("address.zip", BARMELLIN.zip),
  idFact("occupation", "Hydrologist"),
  idFact("phone", "775-555-0169"),
  fact("wages", makeW2FactKey("sierra-basin"), w2, "W-2 from Sierra Basin Water Authority."),
  property(
    "solar-roof",
    { kind: "solar_electric", description: "Rooftop solar array", cost: 18000 },
    `${verbal}: the Reno solar contract, with installation.`,
  ),
  property(
    "solar-water",
    { kind: "solar_water_heating", description: "Solar water heater", cost: 4200 },
    `${verbal}: SRCC-certified solar water heater in Reno.`,
  ),
  property(
    "cabin-wind",
    { kind: "small_wind", description: "Small wind turbine", cost: 6500, home: CABIN },
    `${verbal}: the wind turbine at the Incline Village cabin.`,
  ),
  property(
    "geothermal",
    { kind: "geothermal_heat_pump", description: "Ground-source heat pump", cost: 9000 },
    `${verbal}: Energy Star geothermal heat pump in Reno.`,
  ),
  property(
    "home-battery",
    { kind: "battery_storage", description: "Home battery", cost: 11000, capacityKwh: 13.5 },
    `${verbal}: the 13.5 kWh battery in Reno.`,
  ),
  property(
    "cabin-battery",
    {
      kind: "battery_storage",
      description: "Small cabin battery",
      cost: 1800,
      capacityKwh: 2.5,
      home: CABIN,
    },
    `${verbal}: a 2.5 kWh battery at the cabin.`,
  ),
  property(
    "fuel-cell",
    {
      kind: "fuel_cell",
      description: "Fuel cell",
      cost: 6000,
      capacityKw: 1.7,
      mainHomeInUs: true,
      totalPaidByAllOccupants: 9000,
    },
    `${verbal}: 1.7 kW fuel cell at the Reno home; she paid $6,000 of $9,000, her housemate the rest.`,
  ),
  fact("home_energy", CLEAN_ENERGY_CARRYFORWARD_KEY, 1250, "2024 Form 5695, line 16."),
  invoice("high-desert-hdw-25-3310", envelope),
  invoice("washoe-valley-wvh-8842", mechanical),
  invoice("great-basin-gba-117", audit),
  invoice("tahoe-hearth-thf-2025-061", cabin),
  invoice("lakeside-lm-4471", cottage),
  invoice("sonoran-comfort-scs-90210", casita),
  fact("home_energy", HOME_ENERGY_KEYS.mainHomeInUs, true, `${verbal}: Reno is her main home.`),
  fact("home_energy", HOME_ENERGY_KEYS.originalUser, true, `${verbal}: all new property.`),
  fact("home_energy", HOME_ENERGY_KEYS.ownsMainHome, true, `${verbal}: she owns the Reno home.`),
  fact(
    "home_energy",
    HOME_ENERGY_KEYS.residenceInUs,
    true,
    `${verbal}: the cabin, the cottage and the casita are U.S. homes she uses.`,
  ),
  fact(
    "home_energy",
    HOME_ENERGY_KEYS.placedInServiceByYou,
    true,
    `${verbal}: she placed all the property in service.`,
  ),
  fact(
    "home_energy",
    HOME_ENERGY_KEYS.auditQualifies,
    true,
    `${verbal}: the audit of the Reno home has a written report by a certified auditor.`,
  ),
  fact("home_energy", HOME_ENERGY_KEYS.lastsFiveYears, true, `${verbal}: expected to last.`),
  fact("home_energy", HOME_ENERGY_KEYS.newConstruction, false, `${verbal}: an existing home.`),
  fact(
    "home_energy",
    HOME_ENERGY_KEYS.enablingBothIn2025,
    true,
    `${verbal}: the panel and the heat pumps went in during 2025.`,
  ),
];
