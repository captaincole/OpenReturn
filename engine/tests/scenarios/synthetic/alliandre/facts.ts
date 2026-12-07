/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the W-2 boxes as the document would print them,
 * and the answers she states about the foreign corporation she owns a part
 * of, from its books (Form 5471, its Schedule I-1 and Schedule A (Form 8992)
 * have no input document).
 */

import {
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
  makeCfcTestedItemFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationPartFactKey,
  makeForeignCorporationSchedulePFactKey,
  makeW2FactKey,
  type ForeignCorporationFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import {
  KAASVELD_SCHEDULE_A_SHARES,
  KAASVELD_SHAREHOLDER_INCOME,
  KAASVELD_TESTED_INCOME,
} from "./corporation.js";

export const ALLIANDRE_USER_ID = "alliandre-integration";
export const ALLIANDRE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ALLIANDRE_USER_ID,
  taxYear: ALLIANDRE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const ALLIANDRE = {
  firstName: "Alliandre",
  lastName: "Marivaine",
  ssn: "400-00-8992",
  street: "2214 Belmont Crest Way",
  city: "Nashville",
  state: "TN",
  zip: "37212",
};

const address = {
  line1: ALLIANDRE.street,
  city: ALLIANDRE.city,
  state: ALLIANDRE.state,
  zip: ALLIANDRE.zip,
};

// Her W-2 from a Nashville medical device firm (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Cumberland Optics Inc",
  employerEin: "00-0008992",
  employerAddress: {
    line1: "800 Rosa Parks Boulevard",
    city: "Nashville",
    state: "TN",
    zip: "37208",
  },
  employee: {
    firstName: ALLIANDRE.firstName,
    lastName: ALLIANDRE.lastName,
    ssn: ALLIANDRE.ssn,
    address,
  },
  box1: 152000,
  box2: 26400,
  box3: 152000,
  box4: 9424,
  box5: 152000,
  box6: 2204,
};

/*
 * Kaasveld Precisie B.V. (made up): a Dutch maker of precision optics that a
 * German group controls. It is a controlled foreign corporation through the
 * group's U.S. subsidiary, and Alliandre, who is not related to the group,
 * owns 15% of its shares directly: an unrelated section 958(a) U.S.
 * shareholder of a foreign-controlled CFC, Category 5b
 * (irs-5471-inst-2025::sec::categories-of-filers::b01 and after).
 */
const kaasveld: ForeignCorporationFactValue = {
  owner: "taxpayer",
  categories: ["5b"],
  votingStockPercentage: 15,
  periodBeginning: "2025-01-01",
  periodEnding: "2025-12-31",
  name: "Kaasveld Precisie B.V.",
  address: "Industrieweg 41, 5651 GV Eindhoven, Netherlands",
  referenceId: "KAASVELD2016",
  country: "Netherlands",
  incorporationDate: "2016-05-12",
  principalPlaceOfBusiness: "Netherlands",
  businessActivityCode: "333310",
  businessActivity: "Optical instrument and lens manufacturing",
  functionalCurrency: "EUR",
  shareholderIncome: KAASVELD_SHAREHOLDER_INCOME,
};

const SLUG = "kaasveld-precisie";

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ALLIANDRE_USER_ID, taxYear: ALLIANDRE_TAX_YEAR, suffix, value });

export const alliandreFacts: TaxFactRow[] = [
  idFact("name.first", ALLIANDRE.firstName),
  idFact("name.last", ALLIANDRE.lastName),
  idFact("ssn", ALLIANDRE.ssn),
  idFact("dob", "07/14/1981"),
  idFact("address.street", ALLIANDRE.street),
  idFact("address.city", ALLIANDRE.city),
  idFact("address.state", ALLIANDRE.state),
  idFact("address.zip", ALLIANDRE.zip),
  idFact("occupation", "Optical engineer"),
  idFact("phone", "615-555-0188"),
  fact("wages", makeW2FactKey("cumberland-optics"), w2, "W-2 from Cumberland Optics."),
  fact(
    "foreign",
    makeForeignCorporationFactKey(SLUG),
    kaasveld,
    "Stated by Alliandre from Kaasveld Precisie B.V.'s 2025 shareholder report.",
  ),
  fact(
    "foreign",
    makeForeignCorporationPartFactKey(SLUG, FOREIGN_CORPORATION_TESTED_INCOME_PART),
    KAASVELD_TESTED_INCOME,
    "Stated by Alliandre from the GILTI schedule Kaasveld's finance office sent its U.S. shareholders.",
  ),
  fact(
    "foreign",
    makeCfcTestedItemFactKey(SLUG),
    KAASVELD_SCHEDULE_A_SHARES,
    "Stated by Alliandre from her adviser's pro rata share computation for 2025.",
  ),
  fact(
    "foreign",
    makeForeignCorporationSchedulePFactKey(SLUG),
    { categories: [{ code: "GEN" }] },
    "Stated by Alliandre: no PTEP distributions from Kaasveld Precisie B.V. in 2025.",
  ),
];
