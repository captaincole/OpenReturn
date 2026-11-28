/*
 * Made-up taxpayer (README.md): a single filer in Chula Vista, California,
 * who supports her brother and her mother in Tijuana, Mexico. Neither has
 * an SSN or an ITIN, so each needs an FTB 3568 for California's dependent
 * exemption credit. Every name, number and address is invented. No fact
 * here has a document: the W-2 has no PDF, and the identification documents
 * FTB 3568 lists are copies attached to the return, never read.
 */

import {
  makeCaNoIdDependentFactKey,
  makeDependentFactKey,
  makeW2FactKey,
  type CaNoIdDependentFactValue,
  type DependentFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const COLAVAERE_USER_ID = "colavaere-synthetic";
export const COLAVAERE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "1187 Palomar Vista Ct", city: "Chula Vista", state: "CA", zip: "91911" };
const TAXPAYER = { firstName: "Colavaere", lastName: "Ibarra", ssn: "400-00-0611" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: COLAVAERE_USER_ID,
  taxYear: COLAVAERE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: COLAVAERE_USER_ID, taxYear: COLAVAERE_TAX_YEAR, suffix, value });

const logisticsW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Bayfront Logistics Group",
  employerEin: "12-3456791",
  employerAddress: { line1: "2600 Harbor Dr", city: "San Diego", state: "CA", zip: "92113" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 72000,
  box2: 7400,
  box3: 72000,
  box4: 4464,
  box5: 72000,
  box6: 1044,
  box14: [{ label: "CA SDI", amount: 864 }],
  box15: "CA",
  box16: 72000,
  box17: 2650,
};

const JOAQUIN = "joaquin-ibarra";
const ROSA = "rosa-ibarra";

/* A relative who lives in Mexico all year, with no SSN or ITIN: a qualifying relative, no federal credit. */
const relativeInMexico = (
  firstName: string,
  lastName: string,
  relationship: string,
  dob: string,
  grossIncome: number,
): DependentFactValue => ({
  firstName,
  lastName,
  relationship,
  dob,
  monthsLivedWithYou: 0,
  livedInUs: false,
  usCitizenOrResident: false,
  fullTimeStudent: false,
  permanentlyDisabled: false,
  grossIncome,
});

const TIJUANA_HOME = {
  street: "Calle Ignacio Comonfort 2318",
  apartment: "Int. 4",
  city: "Tijuana",
  country: "Mexico" as const,
  provinceStateCounty: "Baja California",
  postalCode: "22105",
};

/* Joaquin: in San Diego some days for a crafts buyer; a U.S. mailing box in San Ysidro. */
const joaquinNoId: CaNoIdDependentFactValue = {
  residentOfMexicoOrCanada: true,
  eligibleForItinOrSsn: false,
  middleName: "Andres",
  suffix: "JR",
  sex: "male",
  countryOfBirth: "Mexico",
  birthCity: "Tijuana",
  birthProvince: "Baja California",
  usMailingAddress: {
    street: "4370 Camino de la Plaza",
    apartment: "Ste 108",
    privateMailbox: "PMB 2214",
    city: "San Ysidro",
    state: "CA",
    zip: "92173-3041",
  },
  foreignAddress: TIJUANA_HOME,
  citizenship: ["Mexico"],
  foreignTaxIdNumber: "IAQJ990422KT7",
  documents: [
    { type: "passport", issuedBy: "Mexico", number: "G48213976", expirationDate: "03/18/2030" },
    {
      type: "drivers_license",
      issuedBy: "Baja California, Mexico",
      number: "BC2210457",
      expirationDate: "09/30/2027",
    },
    {
      type: "other",
      issuedBy: "Instituto Nacional Electoral, Mexico",
      number: "IBQJ99042202H400",
      expirationDate: "12/31/2032",
    },
  ],
  schoolOrCompany: { name: "Harbor Craft Imports", city: "San Diego", state: "CA" },
};

/* Rosa: her name at birth is on her birth certificate; no U.S. mailing address. */
const rosaNoId: CaNoIdDependentFactValue = {
  residentOfMexicoOrCanada: true,
  eligibleForItinOrSsn: false,
  middleName: "Elena",
  sex: "female",
  countryOfBirth: "Mexico",
  birthCity: "Mexicali",
  birthProvince: "Baja California",
  nameAtBirth: { firstName: "Rosa", middleName: "Elena", lastName: "Quintero Lopez" },
  foreignAddress: TIJUANA_HOME,
  citizenship: ["Mexico"],
  documents: [
    { type: "birth_certificate", issuedBy: "Registro Civil, Baja California, Mexico" },
    {
      type: "other",
      issuedBy: "Instituto Nacional Electoral, Mexico",
      number: "QULR58113002M700",
      expirationDate: "12/31/2029",
    },
  ],
};

export const colavaereFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "05/09/1984"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "San Diego"),
  idFact("occupation", "Freight coordinator"),
  idFact("phone", "619-555-0161"),
  fact("wages", makeW2FactKey("bayfront"), logisticsW2, "W-2 from Bayfront Logistics Group."),
  fact(
    "dependents",
    makeDependentFactKey(JOAQUIN),
    relativeInMexico("Joaquin", "Ibarra Quintero", "Brother", "04/22/1999", 3100),
    "Verbal: brother, lives in Tijuana; she pays most of his support.",
  ),
  fact(
    "dependents",
    makeDependentFactKey(ROSA),
    relativeInMexico("Rosa", "Ibarra", "Mother", "11/30/1958", 2400),
    "Verbal: mother, lives in Tijuana; she pays most of her support.",
  ),
  fact(
    "dependents",
    makeCaNoIdDependentFactKey(JOAQUIN),
    joaquinNoId,
    "Verbal, with copies of his passport, license and voter card for FTB 3568.",
  ),
  fact(
    "dependents",
    makeCaNoIdDependentFactKey(ROSA),
    rosaNoId,
    "Verbal, with copies of her birth certificate and voter card for FTB 3568.",
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact("use_tax", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
];
