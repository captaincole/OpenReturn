/*
 * A made-up taxpayer (README.md): an enrolled member of a made-up federally
 * recognized California tribe, single, a full-year California resident who
 * moved onto her tribe's rancheria in February. Her wages from the tribe's
 * casino and its government, and the tribe's per capita payments, are exempt
 * for California (FTB 3504); her wages from a school district off the
 * rancheria are not. Every name, number and address is invented. No document
 * has a PDF: the W-2s and the 1099-MISC are existing kinds, and the
 * certification is the member's answers.
 */

import {
  CA_TRIBAL_MEMBER_CATEGORY,
  CA_TRIBAL_MEMBER_KEYS,
  makeMiscIncomeFactKey,
  makeW2FactKey,
  type CaTribalMemberFactValue,
  type MiscIncomeFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ZARINE_USER_ID = "zarine-synthetic";
export const ZARINE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "7 Sweetgrass Lane", city: "Upper Lake", state: "CA", zip: "95485" };
const TAXPAYER = { firstName: "Zarine", lastName: "Ashgrove", ssn: "400-00-0521" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ZARINE_USER_ID,
  taxYear: ZARINE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ZARINE_USER_ID, taxYear: ZARINE_TAX_YEAR, suffix, value });

/* The tribe's casino on the rancheria: she started on March 1, after the move. No California wages. */
const casinoW2: W2FactValue = {
  employerName: "Cedar Hollow Casino Resort",
  employerEin: "12-3456791",
  employerAddress: { line1: "1 Rancheria Road", city: "Upper Lake", state: "CA", zip: "95485" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 41800,
  box2: 3900,
  box3: 41800,
  box4: 2591.6,
  box5: 41800,
  box6: 606.1,
};

/* The tribe's government office on the reservation's upper tract: grant writing from September. */
const tribalCouncilW2: W2FactValue = {
  employerName: "Cedar Hollow Band Tribal Council",
  employerEin: "12-3456792",
  employerAddress: { line1: "40 Council Hill", city: "Upper Lake", state: "CA", zip: "95485" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 9600,
  box2: 700,
  box3: 9600,
  box4: 595.2,
  box5: 9600,
  box6: 139.2,
};

/* A school district off the rancheria: substitute teaching in January and February. Taxable for California. */
const schoolW2: W2FactValue = {
  employerName: "Clearwater Unified School District",
  employerEin: "12-3456793",
  employerAddress: { line1: "300 Lakeview Ave", city: "Lakeport", state: "CA", zip: "95453" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 4350,
  box2: 220,
  box3: 4350,
  box4: 269.7,
  box5: 4350,
  box6: 63.08,
  box14: [{ label: "CA SDI", amount: 52.2 }],
  box15: "CA",
  box16: 4350,
  box17: 48,
};

/* The tribe's per capita payments, paid each quarter from March: box 3, other income. */
const perCapita: MiscIncomeFactValue = {
  payerName: "Cedar Hollow Band of Indians",
  payerTin: "12-3456794",
  box3: 16000,
  box4: 1600,
};

const certification: CaTribalMemberFactValue = {
  tribeName: "Cedar Hollow Band of Indians",
  enrollmentNumber: "CHB-04417",
  federallyRecognizedCaliforniaTribe: true,
  residesInOwnTribesIndianCountry: true,
  residences: [
    { reservation: "Cedar Hollow Rancheria", from: "2025-02-15", to: "2025-08-31" },
    {
      reservation: "Cedar Hollow Reservation, Upper Tract",
      from: "2025-09-01",
      to: "2025-12-31",
    },
  ],
  designee: { name: "Danella Ortiz-Kane", title: "Tribal Enrollment Officer" },
  exemptIncome: [
    {
      source: "Cedar Hollow Casino Resort",
      workAddress: "1 Rancheria Road, Upper Lake, CA 95485",
      type: "wages",
      amount: 41800,
    },
    {
      source: "Cedar Hollow Band Tribal Council",
      workAddress: "40 Council Hill, Upper Lake, CA 95485",
      type: "wages",
      amount: 9600,
    },
    { source: "Cedar Hollow Band of Indians", type: "per_capita", amount: 16000 },
  ],
  propertiesOutsideIndianCountry: [
    {
      address: "215 Lakeshore Blvd, Lakeport, CA 95453",
      usage: "Personal",
      whoResided: "Zarine, then brother",
      from: "2025-01-01",
      to: "2025-02-14",
    },
    {
      address: "3 Pine Ridge Rd, Cobb, CA 95426",
      usage: "Vacation",
      whoResided: "Zarine, one week",
      from: "2025-07-04",
      to: "2025-07-11",
    },
  ],
};

export const zarineFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "10/03/1990"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Lake"),
  idFact("occupation", "Casino host"),
  idFact("phone", "707-555-0182"),
  fact("wages", makeW2FactKey("cedar-hollow-casino"), casinoW2, "W-2 from the casino."),
  fact("wages", makeW2FactKey("cedar-hollow-council"), tribalCouncilW2, "W-2 from the council."),
  fact("wages", makeW2FactKey("clearwater-usd"), schoolW2, "W-2 from the school district."),
  fact("other", makeMiscIncomeFactKey("cedar-hollow-band"), perCapita, "1099-MISC from the tribe."),
  fact(
    CA_TRIBAL_MEMBER_CATEGORY,
    CA_TRIBAL_MEMBER_KEYS.taxpayer,
    certification,
    "Verbal: enrolled member; moved onto the rancheria Feb 15; designee on file with the FTB.",
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: tribal health plan."),
  fact("use_tax", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
];
