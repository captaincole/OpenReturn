/*
 * A made-up married couple (README.md): every name and amount is invented. No
 * input documents: the facts are the boxes as the W-2s would print them, and
 * the answers the couple states.
 */

import {
  SPOUSE_KEYS,
  makeLanguagePreferenceFactKey,
  makeW2FactKey,
  type LanguagePreferenceFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const SAMITSU_USER_ID = "samitsu-integration";
export const SAMITSU_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: SAMITSU_USER_ID,
  taxYear: SAMITSU_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const SAMITSU = {
  firstName: "Samitsu",
  lastName: "Okadera",
  ssn: "400-00-6101",
  street: "2280 Desert Marigold Lane",
  city: "Henderson",
  state: "NV",
  zip: "89052",
};

export const BENEDITA = { firstName: "Benedita", lastName: "Okadera", ssn: "400-00-6102" };

const address = {
  line1: SAMITSU.street,
  city: SAMITSU.city,
  state: SAMITSU.state,
  zip: SAMITSU.zip,
};

// Samitsu's W-2 from Silver Mesa Hospitality (made up).
const samitsuW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Silver Mesa Hospitality LLC",
  employerEin: "00-0006101",
  employerAddress: { line1: "410 Lake Mead Parkway", city: "Henderson", state: "NV", zip: "89015" },
  employee: { firstName: SAMITSU.firstName, lastName: SAMITSU.lastName, ssn: SAMITSU.ssn, address },
  box1: 41200,
  box2: 2300,
  box3: 41200,
  box4: 2554.4,
  box5: 41200,
  box6: 597.4,
};

// Benedita's W-2 from Sunridge Garden Center (made up).
const beneditaW2: W2FactValue = {
  owner: "spouse",
  employerName: "Sunridge Garden Center Inc",
  employerEin: "00-0006102",
  employerAddress: { line1: "75 Horizon Ridge Road", city: "Henderson", state: "NV", zip: "89012" },
  employee: {
    firstName: BENEDITA.firstName,
    lastName: BENEDITA.lastName,
    ssn: BENEDITA.ssn,
    address,
  },
  box1: 28600,
  box2: 1150,
  box3: 28600,
  box4: 1773.2,
  box5: 28600,
  box6: 414.7,
};

// Samitsu asks for IRS letters in Japanese (box 012); Benedita in Portuguese (box 008).
const samitsuLanguage: LanguagePreferenceFactValue = { choice: "japanese" };
const beneditaLanguage: LanguagePreferenceFactValue = { choice: "portuguese" };

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: SAMITSU_USER_ID, taxYear: SAMITSU_TAX_YEAR, suffix, value });

export const samitsuFacts: TaxFactRow[] = [
  idFact("name.first", SAMITSU.firstName),
  idFact("name.last", SAMITSU.lastName),
  idFact("ssn", SAMITSU.ssn),
  idFact("dob", "07/14/1981"),
  idFact("address.street", SAMITSU.street),
  idFact("address.city", SAMITSU.city),
  idFact("address.state", SAMITSU.state),
  idFact("address.zip", SAMITSU.zip),
  idFact("occupation", "Hotel night auditor"),
  idFact("phone", "702-555-0161"),
  fact("identity", SPOUSE_KEYS.firstName, BENEDITA.firstName, "Stated by Samitsu."),
  fact("identity", SPOUSE_KEYS.lastName, BENEDITA.lastName, "Stated by Samitsu."),
  fact("identity", SPOUSE_KEYS.occupation, "Nursery worker", "Stated by Samitsu."),
  fact("identity", SPOUSE_KEYS.ssn, BENEDITA.ssn, "Benedita's W-2, box a."),
  fact("identity", SPOUSE_KEYS.dob, "02/03/1984", "Stated by Benedita."),
  fact("wages", makeW2FactKey("silver-mesa"), samitsuW2, "W-2 from Silver Mesa Hospitality."),
  fact("wages", makeW2FactKey("sunridge-garden"), beneditaW2, "W-2 from Sunridge Garden Center."),
  fact(
    "identity",
    makeLanguagePreferenceFactKey("taxpayer"),
    samitsuLanguage,
    "Stated by Samitsu: she wants IRS letters in Japanese from now on.",
  ),
  fact(
    "identity",
    makeLanguagePreferenceFactKey("spouse"),
    beneditaLanguage,
    "Stated by Benedita: she wants IRS letters in Portuguese from now on.",
  ),
];
