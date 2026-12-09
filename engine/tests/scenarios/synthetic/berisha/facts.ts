/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the W-2 fact is the boxes as the form would print them, and the
 * daycare and home answers are what she states from her records (Form 8829 has
 * no information return).
 */

import {
  EIC_KEYS,
  makeBusinessFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const BERISHA_USER_ID = "berisha-integration";
export const BERISHA_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: BERISHA_USER_ID,
  taxYear: BERISHA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const BERISHA = {
  firstName: "Berisha",
  lastName: "Tolvane",
  ssn: "400-00-8829",
  street: "5521 Desert Primrose Lane",
  city: "Henderson",
  state: "NV",
  zip: "89052",
};

const address = {
  line1: BERISHA.street,
  city: BERISHA.city,
  state: BERISHA.state,
  zip: BERISHA.zip,
};

// An evening job at a recreation center (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Sunridge Recreation Center Inc",
  employerEin: "00-0008829",
  employerAddress: { line1: "900 Galleria Drive", city: "Henderson", state: "NV", zip: "89011" },
  employee: { firstName: BERISHA.firstName, lastName: BERISHA.lastName, ssn: BERISHA.ssn, address },
  box1: 18400,
  box2: 950,
  box3: 18400,
  box4: 1140.8,
  box5: 18400,
  box6: 266.8,
};

/*
 * Her licensed family daycare, in the home she owns. The playroom and the nap
 * room (1,320 of 2,400 square feet) are used for daycare 2,990 hours and by the
 * family the rest of the time, so lines 4–6 apply.
 */
const daycare: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Family daycare",
  code: "624410",
  name: "Primrose Lane Family Daycare",
  address: { street: BERISHA.street, city: BERISHA.city, state: BERISHA.state, zip: BERISHA.zip },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 26000,
  expenses: { advertising: 300, insurance: 1100, supplies: 6200, taxesAndLicenses: 250 },
  otherExpenses: [{ description: "Food for daycare children", amount: 9800 }],
  depreciation: { priorYearMacrs: 0 },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
  homeOfficeActual: {
    businessSquareFeet: 1320,
    homeSquareFeet: 2400,
    // 11 hours on 250 weekdays and 6 hours on 40 Saturdays: 2,750 + 240.
    daycare: { hoursUsed: 2990 },
    allGrossIncomeFromHome: true,
    ownsHome: true,
    mortgageInterest: 14200,
    realEstateTaxes: 4800,
    // Painting the playroom, $600, at the share of hours the room is used for daycare.
    direct: { repairsAndMaintenance: 205 },
    indirect: { insurance: 1900, repairsAndMaintenance: 1200, utilities: 4600 },
    operatingExpenseCarryover: 350,
    casualtyAndDepreciationCarryover: 2100,
    // Her 2024 Form 8829 had no casualty loss: the line 44 carryover is all depreciation.
    casualtyCarryover: 0,
    homeDepreciation: {
      basisOrValue: 310000,
      landValue: 70000,
      firstUsedYear: 2019,
      firstUsedMonth: 3,
    },
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: BERISHA_USER_ID, taxYear: BERISHA_TAX_YEAR, suffix, value });

export const berishaFacts: TaxFactRow[] = [
  idFact("name.first", BERISHA.firstName),
  idFact("name.last", BERISHA.lastName),
  idFact("ssn", BERISHA.ssn),
  idFact("dob", "06/02/1981"),
  idFact("address.street", BERISHA.street),
  idFact("address.city", BERISHA.city),
  idFact("address.state", BERISHA.state),
  idFact("address.zip", BERISHA.zip),
  idFact("occupation", "Daycare provider"),
  idFact("phone", "702-555-0182"),
  fact("wages", makeW2FactKey("sunridge-recreation"), w2, "W-2 from Sunridge Recreation Center."),
  // The earned income credit questions, for a filer with no qualifying child.
  fact("other", EIC_KEYS.nonresidentAlien, false, "Stated by Berisha: a U.S. citizen."),
  fact("other", EIC_KEYS.mainHomeInUs, true, "Stated by Berisha: lived in Henderson all year."),
  fact("other", EIC_KEYS.claimableAsDependent, false, "Stated by Berisha: no one can claim her."),
  fact("other", EIC_KEYS.qualifyingChildOfAnother, false, "Stated by Berisha."),
  fact("other", EIC_KEYS.deniedInEarlierYear, false, "Stated by Berisha: never denied."),
  fact("other", EIC_KEYS.barredByIrs, false, "Stated by Berisha: no IRS notice."),
  fact(
    "self_employment",
    makeBusinessFactKey("primrose-lane-daycare"),
    daycare,
    "Stated by Berisha: her daycare's books, her 2024 Form 8829, the county tax bill and the mortgage statement.",
  ),
];
