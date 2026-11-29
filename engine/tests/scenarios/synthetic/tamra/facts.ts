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
 * The Form 8993 amounts as stated. Parts I and II fill every line of the
 * form; the taxable income (line 24) is below FDII plus GILTI, so the
 * limitation of lines 25 to 27 applies.
 */
const section250: Section250DeductionFactValue = {
  deductionEligibleIncome: {
    grossIncome: 2_400_000,
    exclusions: {
      section951a1: 120_000,
      section951A: 300_000,
      financialServices: 15_000,
      cfcDividends: 40_000,
      domesticOilAndGas: 10_000,
      foreignBranch: 25_000,
      intangiblePropertySales: 30_000,
      otherPropertySales: 20_000,
    },
    allocableDeductions: 640_000,
    qualifiedBusinessAssetInvestment: 3_000_000,
    partnershipQualifiedBusinessAssetInvestment: 500_000,
  },
  foreignDerivedIncome: {
    grossReceipts: { generalProperty: 900_000, intangibleProperty: 150_000, services: 200_000 },
    partnershipGrossReceipts: {
      generalProperty: 100_000,
      intangibleProperty: 20_000,
      services: 30_000,
    },
    costOfGoodsSold: { generalProperty: 400_000, intangibleProperty: 10_000, services: 40_000 },
    partnershipCostOfGoodsSold: {
      generalProperty: 50_000,
      intangibleProperty: 5_000,
      services: 10_000,
    },
    allocableDeductions: { generalProperty: 60_000, intangibleProperty: 15_000, services: 25_000 },
    partnershipAllocableDeductions: {
      generalProperty: 8_000,
      intangibleProperty: 2_000,
      services: 5_000,
    },
    interestDeductions: 45_000,
    researchDeductions: 30_000,
    otherApportionedDeductions: 20_000,
    partnershipOtherApportionedDeductions: 5_000,
  },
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
