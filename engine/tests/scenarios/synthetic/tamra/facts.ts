/*
 * A made-up taxpayer (README.md): every name and amount is invented. Her W-2
 * is the boxes as the document would print them. The Form 8993 amounts have no
 * official document: she states them from the computations her controlled
 * foreign corporation's accountants prepared.
 */

import {
  makeW2FactKey,
  SECTION_250_DEDUCTION_CATEGORY,
  SECTION_250_DEDUCTION_FACT_KEY,
  type Section250DeductionFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const TAMRA_USER_ID = "tamra-integration";
export const TAMRA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: TAMRA_USER_ID,
  taxYear: TAMRA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const TAMRA = {
  firstName: "Tamra",
  lastName: "Quillfeather",
  ssn: "400-00-8993",
  street: "88 Harbor Crest Lane",
  city: "Galveston",
  state: "TX",
  zip: "77550",
};

const address = { line1: TAMRA.street, city: TAMRA.city, state: TAMRA.state, zip: TAMRA.zip };

// W-2 from a made-up export consulting firm.
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Gulfline Trade Advisors LLC",
  employerEin: "00-0008993",
  employerAddress: {
    line1: "2100 Seawall Boulevard",
    city: "Galveston",
    state: "TX",
    zip: "77550",
  },
  employee: { firstName: TAMRA.firstName, lastName: TAMRA.lastName, ssn: TAMRA.ssn, address },
  box1: 185000,
  box2: 34000,
  box3: 176100,
  box4: 10918.2,
  box5: 185000,
  box6: 2682.5,
};

/*
 * The Form 8993 amounts as stated. A 962 electing individual has no DEI or
 * FDDEI (decision 8993-3), so she states no Part I or II. Her section 962
 * taxable income (line 24) is her inclusions and their section 78 amounts:
 * $120,000 under section 951(a)(1), the $250,000 GILTI inclusion and the
 * $50,000 section 78 amount (26 CFR 1.962-1(b)(1)(i)(A)).
 */
const section250: Section250DeductionFactValue = {
  giltiInclusion: 250_000,
  taxableIncome: 420_000,
  section78GrossUpOnGilti: 50_000,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: TAMRA_USER_ID, taxYear: TAMRA_TAX_YEAR, suffix, value });

export const tamraFacts: TaxFactRow[] = [
  idFact("name.first", TAMRA.firstName),
  idFact("name.last", TAMRA.lastName),
  idFact("ssn", TAMRA.ssn),
  idFact("dob", "06/09/1979"),
  idFact("address.street", TAMRA.street),
  idFact("address.city", TAMRA.city),
  idFact("address.state", TAMRA.state),
  idFact("address.zip", TAMRA.zip),
  idFact("occupation", "Trade consultant"),
  idFact("phone", "409-555-0193"),
  fact("wages", makeW2FactKey("gulfline-trade"), w2, "W-2 from Gulfline Trade Advisors."),
  fact(
    SECTION_250_DEDUCTION_CATEGORY,
    SECTION_250_DEDUCTION_FACT_KEY,
    section250,
    "Verbal, 2026-11-29: section 962 election for her CFC; the section 250 computation from the CFC's accountants, with Form 8992 Part II line 5 and Form 1118 Schedule A column 3(b).",
  ),
];
