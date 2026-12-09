/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the W-2 boxes as the document would print them,
 * and the answers she states about the foreign corporation she owns a part
 * of, from its books (Form 5471 and Schedule Q have no input document).
 */

import {
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
  makeCfcTestedItemFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationPartFactKey,
  makeForeignCorporationSchedulePFactKey,
  makeForeignCorporationScheduleQFactKey,
  makeW2FactKey,
  type ForeignCorporationFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import {
  HARROWGATE_SCHEDULE_A_SHARES,
  HARROWGATE_SCHEDULE_Q,
  HARROWGATE_SHAREHOLDER_INCOME,
  HARROWGATE_TESTED_INCOME,
} from "./corporation.js";

export const NAEAN_USER_ID = "naean-integration";
export const NAEAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: NAEAN_USER_ID,
  taxYear: NAEAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const NAEAN = {
  firstName: "Naean",
  lastName: "Corrowfield",
  ssn: "400-00-5472",
  street: "4180 Juniper Crest Drive",
  city: "Reno",
  state: "NV",
  zip: "89509",
};

const address = { line1: NAEAN.street, city: NAEAN.city, state: NAEAN.state, zip: NAEAN.zip };

// Her W-2 from a Reno engineering firm (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Truckee Meadows Sensor Works Inc",
  employerEin: "00-0005472",
  employerAddress: { line1: "250 Ridgeline Parkway", city: "Reno", state: "NV", zip: "89521" },
  employee: { firstName: NAEAN.firstName, lastName: NAEAN.lastName, ssn: NAEAN.ssn, address },
  box1: 145000,
  box2: 24800,
  box3: 145000,
  box4: 8990,
  box5: 145000,
  box6: 2102.5,
};

/*
 * Harrowgate Instruments Limited (made up): an English company that a
 * Scottish group controls. It is a controlled foreign corporation through
 * the group's U.S. subsidiary, and Naean, who is not related to the group,
 * owns 12% of its shares directly: an unrelated section 958(a) U.S.
 * shareholder of a foreign-controlled CFC, Category 5b
 * (irs-5471-inst-2025::sec::categories-of-filers::b01 and after).
 */
const harrowgate: ForeignCorporationFactValue = {
  owner: "taxpayer",
  categories: ["5b"],
  votingStockPercentage: 12,
  periodBeginning: "2025-01-01",
  periodEnding: "2025-12-31",
  name: "Harrowgate Instruments Limited",
  address: "7 Mill Lane, Harrogate HG1 2PL, United Kingdom",
  referenceId: "HARROWGATE2021",
  country: "United Kingdom",
  incorporationDate: "2008-03-04",
  principalPlaceOfBusiness: "United Kingdom",
  businessActivityCode: "334500",
  businessActivity: "Measuring and control instrument manufacturer",
  functionalCurrency: "GBP",
  shareholderIncome: HARROWGATE_SHAREHOLDER_INCOME,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: NAEAN_USER_ID, taxYear: NAEAN_TAX_YEAR, suffix, value });

export const naeanFacts: TaxFactRow[] = [
  idFact("name.first", NAEAN.firstName),
  idFact("name.last", NAEAN.lastName),
  idFact("ssn", NAEAN.ssn),
  idFact("dob", "02/22/1979"),
  idFact("address.street", NAEAN.street),
  idFact("address.city", NAEAN.city),
  idFact("address.state", NAEAN.state),
  idFact("address.zip", NAEAN.zip),
  idFact("occupation", "Sensor engineer"),
  idFact("phone", "775-555-0182"),
  fact(
    "wages",
    makeW2FactKey("truckee-meadows-sensor-works"),
    w2,
    "W-2 from Truckee Meadows Sensor Works.",
  ),
  fact(
    "foreign",
    makeForeignCorporationFactKey("harrowgate-instruments"),
    harrowgate,
    "Stated by Naean from Harrowgate Instruments Limited's 2025 accounts and her adviser's Worksheet A.",
  ),
  fact(
    "foreign",
    makeForeignCorporationScheduleQFactKey("harrowgate-instruments"),
    HARROWGATE_SCHEDULE_Q,
    "Stated by Naean from the income group schedules Harrowgate's finance office sent its U.S. shareholders.",
  ),
  fact(
    "foreign",
    makeForeignCorporationPartFactKey(
      "harrowgate-instruments",
      FOREIGN_CORPORATION_TESTED_INCOME_PART,
    ),
    HARROWGATE_TESTED_INCOME,
    "Stated by Naean from the GILTI schedule Harrowgate's finance office sent its U.S. shareholders.",
  ),
  fact(
    "foreign",
    makeCfcTestedItemFactKey("harrowgate-instruments"),
    HARROWGATE_SCHEDULE_A_SHARES,
    "Stated by Naean from her adviser's pro rata share computation for 2025.",
  ),
  fact(
    "foreign",
    makeForeignCorporationSchedulePFactKey("harrowgate-instruments"),
    { categories: [{ code: "GEN" }] },
    "Stated by Naean: no PTEP distributions from Harrowgate Instruments Limited in 2025.",
  ),
];
