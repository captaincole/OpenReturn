/*
 * A made-up single filer (README.md): every name and amount is invented. The
 * W-2 fact is the boxes as the W-2 would print them. The mother and the
 * support of her are stated answers; the siblings' signed statements stay
 * with Haman and are not filed.
 */

import {
  makeDependentFactKey,
  makeMultipleSupportFactKey,
  makeW2FactKey,
  type DependentFactValue,
  type MultipleSupportFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const HAMAN_USER_ID = "haman-integration";
export const HAMAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: HAMAN_USER_ID,
  taxYear: HAMAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const HAMAN = {
  firstName: "Haman",
  lastName: "Tallowmere",
  ssn: "400-00-2120",
  street: "3815 Cedar Hollow Lane",
  city: "Spokane",
  state: "WA",
  zip: "99223",
};

const address = { line1: HAMAN.street, city: HAMAN.city, state: HAMAN.state, zip: HAMAN.zip };

const millW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Inland Timberworks Mill",
  employerEin: "00-0002120",
  employerAddress: {
    line1: "1200 North Riverpoint Road",
    city: "Spokane",
    state: "WA",
    zip: "99202",
  },
  employee: { firstName: HAMAN.firstName, lastName: HAMAN.lastName, ssn: HAMAN.ssn, address },
  box1: 64000,
  box2: 5900,
  box3: 64000,
  box4: 3968,
  box5: 64000,
  box6: 928,
};

/* Haman's mother: lives in her own apartment; Haman and his siblings pay most of her support. */
export const ILSABET: DependentFactValue = {
  firstName: "Ilsabet",
  lastName: "Tallowmere",
  ssn: "400-00-2121",
  relationship: "Mother",
  dob: "04/12/1947",
  monthsLivedWithYou: 0,
  livedInUs: true,
  usCitizenOrResident: true,
  grossIncome: 2400,
  multipleSupportAgreement: true,
  // Form 2120 condition 4, the joint return test: she is widowed and filed no 2025 return.
  filedJointReturn: false,
};

export const ILSABET_SLUG = "ilsabet-tallowmere";

/*
 * The support of Ilsabet in 2025: $24,000 in all. Haman 30%, four siblings
 * 16%, 15%, 14% and 12% (each signed a statement), a fifth sibling 5% (not
 * over 10%: not listed, no statement), and Ilsabet's own funds 8%.
 */
export const ILSABET_SUPPORT: MultipleSupportFactValue = {
  totalSupport: 24000,
  supportYouPaid: 7200,
  otherEligiblePersons: [
    {
      firstName: "Brenna",
      lastName: "Tallowmere",
      supportPaid: 3840,
      ssn: "400-00-2122",
      address: {
        line1: "77 Larkspur Way",
        line2: "Apt 4",
        city: "Boise",
        state: "ID",
        zip: "83702",
      },
      signedStatement: true,
    },
    {
      firstName: "Osric",
      lastName: "Tallowmere",
      supportPaid: 3600,
      ssn: "400-00-2123",
      address: { line1: "902 Quarry Street", city: "Missoula", state: "MT", zip: "59801" },
      signedStatement: true,
    },
    {
      firstName: "Mirelle",
      lastName: "Danforth",
      supportPaid: 3360,
      ssn: "400-00-2124",
      address: { line1: "18 Heron Point Drive", city: "Tacoma", state: "WA", zip: "98407" },
      signedStatement: true,
    },
    {
      firstName: "Corin",
      lastName: "Tallowmere",
      supportPaid: 2880,
      ssn: "400-00-2125",
      address: { line1: "4410 Aspen Ridge Road", city: "Bend", state: "OR", zip: "97701" },
      signedStatement: true,
    },
    { firstName: "Pell", lastName: "Tallowmere", supportPaid: 1200 },
  ],
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: HAMAN_USER_ID, taxYear: HAMAN_TAX_YEAR, suffix, value });

export const hamanFacts: TaxFactRow[] = [
  idFact("name.first", HAMAN.firstName),
  idFact("name.last", HAMAN.lastName),
  idFact("ssn", HAMAN.ssn),
  idFact("dob", "09/30/1979"),
  idFact("address.street", HAMAN.street),
  idFact("address.city", HAMAN.city),
  idFact("address.state", HAMAN.state),
  idFact("address.zip", HAMAN.zip),
  idFact("occupation", "Sawmill millwright"),
  idFact("phone", "509-555-0121"),
  fact("wages", makeW2FactKey("inland-timberworks"), millW2, "W-2 from Inland Timberworks Mill."),
  fact("dependents", makeDependentFactKey(ILSABET_SLUG), ILSABET, VERBAL),
  fact(
    "dependents",
    makeMultipleSupportFactKey(ILSABET_SLUG),
    ILSABET_SUPPORT,
    `${VERBAL}: the support of Ilsabet in 2025, and the four signed statements Haman keeps.`,
  ),
];
