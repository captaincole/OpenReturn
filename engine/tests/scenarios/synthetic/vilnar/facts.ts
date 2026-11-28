/*
 * A made-up married couple (README.md): every name and amount is invented. No
 * input documents: the facts are the boxes as the documents would print them,
 * and the answers the couple states.
 */

import {
  ALTERNATIVE_MEDIA_KEYS,
  BLINDNESS_KEYS,
  SPOUSE_KEYS,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const VILNAR_USER_ID = "vilnar-integration";
export const VILNAR_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: VILNAR_USER_ID,
  taxYear: VILNAR_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const VILNAR = {
  firstName: "Vilnar",
  lastName: "Thornquist",
  ssn: "400-00-9000",
  street: "2208 Sagebrush Hollow Lane",
  city: "Reno",
  state: "NV",
  zip: "89523",
};

export const MAELIS = { firstName: "Maelis", lastName: "Thornquist", ssn: "400-00-9001" };

const address = { line1: VILNAR.street, city: VILNAR.city, state: VILNAR.state, zip: VILNAR.zip };

// Vilnar's W-2 from Truckee Meadows Library District (made up).
const vilnarW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Truckee Meadows Library District",
  employerEin: "00-0009000",
  employerAddress: { line1: "301 South Center Street", city: "Reno", state: "NV", zip: "89501" },
  employee: { firstName: VILNAR.firstName, lastName: VILNAR.lastName, ssn: VILNAR.ssn, address },
  box1: 52000,
  box2: 3900,
  box3: 52000,
  box4: 3224,
  box5: 52000,
  box6: 754,
};

// Maelis's W-2 from High Desert Piano Works (made up).
const maelisW2: W2FactValue = {
  owner: "spouse",
  employerName: "High Desert Piano Works LLC",
  employerEin: "00-0009001",
  employerAddress: { line1: "88 Kietzke Lane", city: "Reno", state: "NV", zip: "89502" },
  employee: { firstName: MAELIS.firstName, lastName: MAELIS.lastName, ssn: MAELIS.ssn, address },
  box1: 31000,
  box2: 1700,
  box3: 31000,
  box4: 1922,
  box5: 31000,
  box6: 449.5,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: VILNAR_USER_ID, taxYear: VILNAR_TAX_YEAR, suffix, value });

export const vilnarFacts: TaxFactRow[] = [
  idFact("name.first", VILNAR.firstName),
  idFact("name.last", VILNAR.lastName),
  idFact("ssn", VILNAR.ssn),
  idFact("dob", "07/14/1981"),
  idFact("address.street", VILNAR.street),
  idFact("address.city", VILNAR.city),
  idFact("address.state", VILNAR.state),
  idFact("address.zip", VILNAR.zip),
  idFact("occupation", "Library archivist"),
  idFact("phone", "775-555-0190"),
  fact("identity", SPOUSE_KEYS.firstName, MAELIS.firstName, "Stated by Vilnar."),
  fact("identity", SPOUSE_KEYS.lastName, MAELIS.lastName, "Stated by Vilnar."),
  fact("identity", SPOUSE_KEYS.occupation, "Piano technician", "Stated by Vilnar."),
  fact("identity", SPOUSE_KEYS.ssn, MAELIS.ssn, "Maelis's W-2, box a."),
  fact("identity", SPOUSE_KEYS.dob, "02/03/1984", "Stated by Maelis."),
  // Totally blind, so Form 1040 line 12d checks "You: Are blind" (irs-1040-inst-2025::sec::line-12d::b02).
  fact("identity", BLINDNESS_KEYS.taxpayer, true, "Stated by Vilnar: totally blind since birth."),
  fact(
    "identity",
    ALTERNATIVE_MEDIA_KEYS.taxpayer,
    "braille",
    "Stated by Vilnar: blind since birth; wants IRS letters in braille.",
  ),
  // Low vision but not blind for line 12d: she sees better than 20/200 with glasses (no BLINDNESS_KEYS.spouse fact).
  fact(
    "identity",
    ALTERNATIVE_MEDIA_KEYS.spouse,
    "audio_mp3",
    "Stated by Maelis: low vision (20/80 with glasses); wants IRS letters as an audio file.",
  ),
  fact(
    "wages",
    makeW2FactKey("truckee-meadows-library"),
    vilnarW2,
    "W-2 from the library district.",
  ),
  fact("wages", makeW2FactKey("high-desert-piano"), maelisW2, "W-2 from High Desert Piano Works."),
];
