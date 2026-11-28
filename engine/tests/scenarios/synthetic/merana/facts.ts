/*
 * A made-up single filer in Nevada (README.md): every name and amount is
 * invented. The W-2 fact is the boxes as the document would print them; the
 * two seller reports are in docs/ (generate-docs.ts). The van, the bike repair
 * business and the rest are her answers.
 */

import {
  CLEAN_VEHICLE_KEYS,
  PRIOR_YEAR_KEYS,
  makeBusinessFactKey,
  makeCleanVehicleFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type CleanVehicleFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const MERANA_USER_ID = "merana-integration";
export const MERANA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MERANA_USER_ID,
  taxYear: MERANA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const MERANA = {
  firstName: "Merana",
  lastName: "Talvesh",
  ssn: "400-00-8936",
  street: "2915 Paseo Verde Parkway",
  city: "Henderson",
  state: "NV",
  zip: "89052",
};

const address = {
  line1: MERANA.street,
  city: MERANA.city,
  state: MERANA.state,
  zip: MERANA.zip,
};

// Merana's W-2 from a hospital pharmacy (made up).
const meranaW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Desert Bloom Regional Hospital",
  employerEin: "00-0008936",
  employerAddress: { line1: "4100 Sunridge Heights", city: "Henderson", state: "NV", zip: "89052" },
  employee: {
    firstName: MERANA.firstName,
    lastName: MERANA.lastName,
    ssn: MERANA.ssn,
    address,
  },
  box1: 118000,
  box2: 19500,
  box3: 118000,
  box4: 7316,
  box5: 118000,
  box6: 1711,
};

// Her mobile bicycle repair business, run from the van on weekends (made up).
const bikeRepair: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Mobile bicycle repair",
  code: "811490",
  name: "Talvesh Spoke & Chain",
  address: { street: MERANA.street, city: MERANA.city, state: MERANA.state, zip: MERANA.zip },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 92000,
  expenses: {
    supplies: 12400,
    depreciation: 10000,
    insurance: 2600,
    repairs: 3000,
  },
  specifiedService: false,
};

/*
 * Copy 1 of Schedule A: an electric cargo van for the business, no seller
 * report (a qualified commercial clean vehicle). Contract signed and deposit
 * paid September 26, 2025; delivered October 20, 2025: "acquired" before
 * October 1 (irs-8936-inst-2025::sec::what-s-new::b01). The $10,000 section
 * 179 deduction is part of Schedule C line 13.
 */
export const MERANA_VAN: CleanVehicleFactValue = {
  modelYear: 2025,
  make: "Corvane",
  model: "Haul E2",
  vin: "1CVHE2EV6SA089361",
  placedInServiceDate: "2025-10-20",
  acquiredDate: "2025-09-26",
  kind: "commercial",
  acquiredForUse: true,
  depreciable: true,
  poweredByGasOrDiesel: false,
  grossVehicleWeightRating: 9350,
  basis: 61800,
  section179Deduction: 10000,
  incrementalCost: 7500,
};

/* Copy 2: a new electric hatchback, 40% business use; no credit transferred. */
export const MERANA_NEW_VEHICLE: CleanVehicleFactValue = {
  modelYear: 2025,
  make: "Aurelle",
  model: "Kestra E1",
  vin: "7AUKE1HX2SA089362",
  placedInServiceDate: "2025-04-12",
  acquiredDate: "2025-04-10",
  kind: "new",
  resoldWithin30Days: false,
  acquiredForUse: true,
  tentativeCredit: 7500,
  businessUsePercent: 40,
};

/* Copy 3: a 2021 electric compact for her commute, $12,350 from a dealer; no credit transferred. */
export const MERANA_USED_VEHICLE: CleanVehicleFactValue = {
  modelYear: 2021,
  make: "Pellam",
  model: "Strata EV",
  vin: "3PLMSTEV8MN089363",
  placedInServiceDate: "2025-07-03",
  acquiredDate: "2025-07-02",
  kind: "previously_owned",
  resoldWithin30Days: false,
  acquiredForUse: true,
  salesPrice: 12350,
  claimedUsedCreditInPrior3Years: false,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MERANA_USER_ID, taxYear: MERANA_TAX_YEAR, suffix, value });

export const meranaFacts: TaxFactRow[] = [
  idFact("name.first", MERANA.firstName),
  idFact("name.last", MERANA.lastName),
  idFact("ssn", MERANA.ssn),
  idFact("dob", "11/19/1988"),
  idFact("address.street", MERANA.street),
  idFact("address.city", MERANA.city),
  idFact("address.state", MERANA.state),
  idFact("address.zip", MERANA.zip),
  idFact("occupation", "Pharmacist"),
  idFact("phone", "702-555-0148"),
  fact(
    "wages",
    makeW2FactKey("desert-bloom"),
    meranaW2,
    "W-2 from Desert Bloom Regional Hospital.",
  ),
  fact(
    "self_employment",
    makeBusinessFactKey("spoke-and-chain"),
    bikeRepair,
    "Stated by Merana, from the business's books.",
  ),
  fact(
    "other",
    makeCleanVehicleFactKey("corvane-haul"),
    MERANA_VAN,
    "Stated by Merana: purchase contract, deposit receipt, delivery slip and the van's window sticker (GVWR).",
  ),
  fact(
    "other",
    makeCleanVehicleFactKey("aurelle-kestra"),
    MERANA_NEW_VEHICLE,
    "Seller report (docs/01-seller-report-new-vehicle.pdf); 40% business use from her mileage log, stated by Merana.",
  ),
  fact(
    "other",
    makeCleanVehicleFactKey("pellam-strata"),
    MERANA_USED_VEHICLE,
    "Seller report (docs/02-seller-report-previously-owned-vehicle.pdf); no earlier used-vehicle credit, stated by Merana.",
  ),
  fact("estimated_payments", PRIOR_YEAR_KEYS.federalAgi, 72000, "Stated: 2024 Form 1040 line 11."),
  fact(
    "other",
    CLEAN_VEHICLE_KEYS.priorYearFilingStatus,
    "single",
    "Stated: she filed single for 2024.",
  ),
  fact(
    "other",
    CLEAN_VEHICLE_KEYS.claimableAsDependent,
    false,
    "Stated: nobody can claim her as a dependent.",
  ),
];
