/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the boxes as the W-2 would print them and the
 * taxpayer's answers from her 2024 Schedule B (Form 1116).
 */

import {
  FOREIGN_TAX_CARRYOVER_KEYS,
  FOREIGN_TAX_CREDIT_KEYS,
  PRIOR_YEAR_KEYS,
  makeStatedForeignTaxKey,
  makeW2FactKey,
  type ForeignTaxCarryoverByYearValue,
  type StatedForeignTaxValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const JESSE_USER_ID = "jesse-synthetic";
export const JESSE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

export const JESSE = {
  firstName: "Jesse",
  lastName: "Halloran",
  ssn: "400-00-1163",
  street: "1740 Coral Reef Drive",
  city: "Tampa",
  state: "FL",
  zip: "33602",
};

const address = { line1: JESSE.street, city: JESSE.city, state: JESSE.state, zip: JESSE.zip };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: JESSE_USER_ID,
  taxYear: JESSE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

/* W-2: box 1 holds the wages of the Osaka assignment too (the stated Japanese tax below). */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Gulfline Marine Systems, Inc.",
  employerEin: "00-0001163",
  employerAddress: { line1: "400 N Ashley Dr", city: "Tampa", state: "FL", zip: "33602" },
  employee: { firstName: JESSE.firstName, lastName: JESSE.lastName, ssn: JESSE.ssn, address },
  box1: 120000,
  box2: 18000,
  box3: 120000,
  box4: 7440,
  box5: 120000,
  box6: 1740,
};

/* Japanese income tax on the wages of a three-month Osaka assignment (general category). */
const japaneseTax: StatedForeignTaxValue = {
  payer: "Gulfline Marine Systems, Inc. (Osaka assignment)",
  country: "Japan",
  category: "general",
  incomeKind: "other",
  description: "Wages",
  grossIncome: 30000,
  foreignTaxPaid: 9000,
  foreignTaxInForeignCurrency: 1350000,
  datePaid: "Various",
};

/*
 * The 2024 Schedule B line 8, then what changed since: the 2024 estimated
 * carryback to 2023 was $200 and the actual $250 (line 2a).
 */
const generalCarryover: ForeignTaxCarryoverByYearValue = {
  carryover: { "2015": 450, "2020": 800, "2024": 300 },
  carrybackFrom2024: { estimated: 200, actual: 250 },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: JESSE_USER_ID, taxYear: JESSE_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-28";

export const jesseFacts: TaxFactRow[] = [
  idFact("name.first", JESSE.firstName),
  idFact("name.last", JESSE.lastName),
  idFact("ssn", JESSE.ssn),
  idFact("dob", "04/18/1986"),
  idFact("address.street", JESSE.street),
  idFact("address.city", JESSE.city),
  idFact("address.state", JESSE.state),
  idFact("address.zip", JESSE.zip),
  idFact("occupation", "Naval architect"),
  idFact("phone", "813-555-0163"),
  fact("wages", makeW2FactKey("gulfline-marine"), w2, "W-2 from Gulfline Marine Systems."),
  fact(
    "foreign",
    makeStatedForeignTaxKey("osaka-assignment-2025"),
    japaneseTax,
    `${VERBAL}: Japanese withholding certificate for the Osaka assignment; JPY 1,350,000 at the payment dates' rates.`,
  ),
  fact(
    "foreign",
    FOREIGN_TAX_CARRYOVER_KEYS.byYear.general,
    generalCarryover,
    "2024 Schedule B (Form 1116), general, line 8; 2023 Form 1040-X as processed.",
  ),
  fact(
    "foreign",
    FOREIGN_TAX_CARRYOVER_KEYS.carryback.general,
    0,
    `${VERBAL}: none; 2024 had general excess foreign taxes of its own, so nothing goes back to it.`,
  ),
  fact("other", PRIOR_YEAR_KEYS.foreignLossAccounts, false, `${VERBAL}: none.`),
  fact(
    "foreign",
    FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable,
    false,
    `${VERBAL}: all of the foreign tax is creditable (the common case).`,
  ),
];
