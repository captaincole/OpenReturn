/*
 * A made-up married couple (README.md): every name, address and amount is
 * invented. No input documents: the facts are the boxes as the documents
 * would print them, and the answers the couple states.
 */

import {
  SPOUSE_KEYS,
  makeForm1099SFactKey,
  makeW2FactKey,
  realEstateSaleKeyForForm,
  type Form1099SFactValue,
  type RealEstateSaleFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const DAERID_USER_ID = "daerid-synthetic";
export const DAERID_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-10T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: DAERID_USER_ID,
  taxYear: DAERID_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

/* The new home, bought in August 2025 after the sale. */
const HOME = { line1: "1906 Ridgecrest Pl NE", city: "Bellevue", state: "WA", zip: "98007" };
const TAXPAYER = { firstName: "Daerid", lastName: "Ashwell", ssn: "400-00-1121" };
const SPOUSE = { firstName: "Lyra", lastName: "Ashwell", ssn: "400-00-1122" };

/* Social security wage base for 2025: $176,100, at 6.2%. */
const SOCIAL_SECURITY = { box3: 176100, box4: 10918.2 };

// Daerid's W-2: Medicare 1.45% of $245,000 plus 0.9% of the $45,000 over $200,000 (box 6).
const daeridW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Cascade Freight Systems Inc",
  employerEin: "00-0001121",
  employerAddress: { line1: "800 Fifth Ave", city: "Seattle", state: "WA", zip: "98104" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 245000,
  box2: 58000,
  ...SOCIAL_SECURITY,
  box5: 245000,
  box6: 3957.5,
};

// Lyra's W-2: Medicare 1.45% of $182,000; no extra withholding under $200,000.
const lyraW2: W2FactValue = {
  owner: "spouse",
  employerName: "Puget Sound Pediatrics PLLC",
  employerEin: "00-0001122",
  employerAddress: { line1: "1100 Ninth Ave", city: "Seattle", state: "WA", zip: "98101" },
  employee: { ...SPOUSE, address: HOME },
  box1: 182000,
  box2: 38000,
  ...SOCIAL_SECURITY,
  box5: 182000,
  box6: 2639,
};

export const DAERID_FORM_1099S_KEY = makeForm1099SFactKey("lakeshore-escrow", "fremont-home");

const form1099S: Form1099SFactValue = {
  filerName: "Lakeshore Escrow Services LLC",
  box1: "2025-07-18",
  box2: 1520000,
  box3: "4417 Fremont Ave N, Seattle, WA 98103",
};

/*
 * The Seattle home: bought June 2014 for $780,000, with $95,000 of
 * improvements (a new roof and kitchen); the couple lived in it until the
 * sale. Selling expenses: the agents' commissions, the real estate excise
 * tax and the escrow fees, none of them on the Form 1099-S.
 */
const homeSale: RealEstateSaleFactValue = {
  description: "4417 Fremont Ave N, Seattle, WA",
  dateAcquired: "06/16/2014",
  dateSold: "07/18/2025",
  form1099SKey: DAERID_FORM_1099S_KEY,
  basis: 875000,
  sellingExpenses: 98400,
  use: "main_home",
  mainHome: {
    ownershipTestMet: true,
    useTestMet: true,
    excludedGainOnAnotherHomeWithinTwoYears: false,
    spouseUseTestMet: true,
    spouseExcludedGainOnAnotherHomeWithinTwoYears: false,
    depreciationAfterMay1997: 0,
    nonqualifiedUseAfter2008: false,
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: DAERID_USER_ID, taxYear: DAERID_TAX_YEAR, suffix, value });

export const daeridFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "03/22/1979"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("occupation", "Logistics director"),
  idFact("phone", "425-555-0121"),
  fact("identity", SPOUSE_KEYS.firstName, SPOUSE.firstName, "Stated by Daerid."),
  fact("identity", SPOUSE_KEYS.lastName, SPOUSE.lastName, "Stated by Daerid."),
  fact("identity", SPOUSE_KEYS.occupation, "Pediatrician", "Stated by Lyra."),
  fact("identity", SPOUSE_KEYS.ssn, SPOUSE.ssn, "Lyra's W-2, box a."),
  fact("identity", SPOUSE_KEYS.dob, "09/05/1981", "Stated by Lyra."),
  fact("wages", makeW2FactKey("cascade-freight"), daeridW2, "W-2 from Cascade Freight Systems."),
  fact(
    "wages",
    makeW2FactKey("puget-sound-pediatrics"),
    lyraW2,
    "W-2 from Puget Sound Pediatrics.",
  ),
  fact("other", DAERID_FORM_1099S_KEY, form1099S, "Form 1099-S from Lakeshore Escrow Services."),
  fact(
    "capital_gains",
    realEstateSaleKeyForForm(DAERID_FORM_1099S_KEY),
    homeSale,
    "Stated by Daerid and Lyra: purchase and improvement records, the closing statement, and the exclusion answers (both lived in the home 2014 to 2025, no other home sold).",
  ),
];
