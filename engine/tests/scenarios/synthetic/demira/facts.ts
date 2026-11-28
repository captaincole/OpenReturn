/*
 * A made-up married couple who both died in 2025 (README.md): every name and
 * amount is invented. Their daughter files their joint return and claims the
 * refund. No input documents: the facts are the boxes as the W-2s would print
 * them, and the answers the daughter states.
 */

import {
  DATE_OF_DEATH_KEYS,
  SPOUSE_KEYS,
  makeDeceasedRefundClaimFactKey,
  makeW2FactKey,
  type DeceasedRefundClaimFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const DEMIRA_USER_ID = "demira-integration";
export const DEMIRA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: DEMIRA_USER_ID,
  taxYear: DEMIRA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const DEMIRA = {
  firstName: "Demira",
  lastName: "Talvane",
  ssn: "400-00-1310",
  street: "2208 West Gardner Avenue",
  city: "Spokane",
  state: "WA",
  zip: "99201",
};

export const OREN = { firstName: "Oren", lastName: "Talvane", ssn: "400-00-1311" };

const address = { line1: DEMIRA.street, city: DEMIRA.city, state: DEMIRA.state, zip: DEMIRA.zip };

// Demira's W-2 from Riverpoint Library District (made up): wages to her death in June.
const demiraW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Riverpoint Library District",
  employerEin: "00-0001310",
  employerAddress: { line1: "900 North Monroe Street", city: "Spokane", state: "WA", zip: "99201" },
  employee: { firstName: DEMIRA.firstName, lastName: DEMIRA.lastName, ssn: DEMIRA.ssn, address },
  box1: 31000,
  box2: 3400,
  box3: 31000,
  box4: 1922,
  box5: 31000,
  box6: 449.5,
};

// Oren's W-2 from Latah Creek Hardware (made up): part-time wages to his death in October.
const orenW2: W2FactValue = {
  owner: "spouse",
  employerName: "Latah Creek Hardware LLC",
  employerEin: "00-0001311",
  employerAddress: { line1: "4410 South Cheney Road", city: "Spokane", state: "WA", zip: "99224" },
  employee: { firstName: OREN.firstName, lastName: OREN.lastName, ssn: OREN.ssn, address },
  box1: 14500,
  box2: 1250,
  box3: 14500,
  box4: 899,
  box5: 14500,
  box6: 210.25,
};

/*
 * Their daughter Saria claims each refund: no court appointed anyone, so she
 * files Form 1310 line C (irs-1310-form-2025::sec::line-c::b01). Each parent
 * left a will that names no executor; no representative will be appointed; she
 * will pay out the refund under Washington law.
 */
const sariaClaim: DeceasedRefundClaimFactValue = {
  claimantRole: "other_person",
  claimant: {
    firstName: "Saria",
    middleInitial: "J",
    lastName: "Pike",
    ssn: "400-00-1312",
    address: {
      street: "715 Northeast Brandon Lane",
      apt: "3C",
      city: "Pullman",
      state: "WA",
      zip: "99163",
    },
    phone: "509-555-0131",
  },
  leftWill: true,
  courtAppointedRepresentative: false,
  representativeWillBeAppointed: false,
  payOutUnderStateLaw: true,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: DEMIRA_USER_ID, taxYear: DEMIRA_TAX_YEAR, suffix, value });

const SARIA = "Stated by Saria Pike, their daughter.";

export const demiraFacts: TaxFactRow[] = [
  idFact("name.first", DEMIRA.firstName),
  idFact("name.last", DEMIRA.lastName),
  idFact("ssn", DEMIRA.ssn),
  idFact("dob", "02/09/1966"),
  idFact("address.street", DEMIRA.street),
  idFact("address.city", DEMIRA.city),
  idFact("address.state", DEMIRA.state),
  idFact("address.zip", DEMIRA.zip),
  idFact("occupation", "Librarian"),
  // The return's phone is Saria's: she files it, and the IRS calls her about it.
  idFact("phone", "509-555-0131"),
  fact("identity", SPOUSE_KEYS.firstName, OREN.firstName, SARIA),
  fact("identity", SPOUSE_KEYS.lastName, OREN.lastName, SARIA),
  fact("identity", SPOUSE_KEYS.occupation, "Hardware clerk", SARIA),
  fact("identity", SPOUSE_KEYS.ssn, OREN.ssn, "Oren's W-2, box a."),
  fact("identity", SPOUSE_KEYS.dob, "07/30/1963", SARIA),
  fact("identity", DATE_OF_DEATH_KEYS.taxpayer, "06/14/2025", "Death certificate, kept by Saria."),
  fact("identity", DATE_OF_DEATH_KEYS.spouse, "10/03/2025", "Death certificate, kept by Saria."),
  fact(
    "wages",
    makeW2FactKey("riverpoint-library"),
    demiraW2,
    "W-2 from Riverpoint Library District.",
  ),
  fact("wages", makeW2FactKey("latah-creek-hardware"), orenW2, "W-2 from Latah Creek Hardware."),
  fact("other", makeDeceasedRefundClaimFactKey("taxpayer"), sariaClaim, SARIA),
  fact("other", makeDeceasedRefundClaimFactKey("spouse"), sariaClaim, SARIA),
];
