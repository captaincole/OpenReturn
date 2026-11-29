/*
 * A made-up married couple (README.md): every name and amount is invented. No
 * input documents: the W-2 facts are the boxes as the documents would print
 * them, and the rest are answers the couple states.
 */

import {
  SECTION_1231_KEYS,
  SPOUSE_KEYS,
  makeBusinessPropertySaleFactKey,
  makeSection721cContributionFactKey,
  makeW2FactKey,
  type BusinessPropertySaleFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";
import { EQUIPMENT_CONTRIBUTION, PATENT_CONTRIBUTION } from "./contributions.js";

export const NESUNE_USER_ID = "nesune-integration";
export const NESUNE_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: NESUNE_USER_ID,
  taxYear: NESUNE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const NESUNE = {
  firstName: "Nesune",
  lastName: "Valdane",
  ssn: "400-00-8838",
  street: "2210 Cedar Hollow Lane",
  apt: "Apt 3B",
  city: "Bellevue",
  state: "WA",
  zip: "98004",
};

export const TEODOR = { firstName: "Teodor", lastName: "Valdane", ssn: "400-00-8839" };

const address = { line1: NESUNE.street, city: NESUNE.city, state: NESUNE.state, zip: NESUNE.zip };

// Nesune's W-2 from Larkspur Optics (made up).
const nesuneW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Larkspur Optics Inc",
  employerEin: "00-0008840",
  employerAddress: { line1: "1500 Northup Way", city: "Bellevue", state: "WA", zip: "98004" },
  employee: { firstName: NESUNE.firstName, lastName: NESUNE.lastName, ssn: NESUNE.ssn, address },
  box1: 140000,
  box2: 21000,
  box3: 140000,
  box4: 8680,
  box5: 140000,
  box6: 2030,
};

// Teodor's W-2 from Sammamish Valley Schools (made up).
const teodorW2: W2FactValue = {
  owner: "spouse",
  employerName: "Sammamish Valley School District",
  employerEin: "00-0008841",
  employerAddress: { line1: "400 Lake Hills Blvd", city: "Bellevue", state: "WA", zip: "98007" },
  employee: { firstName: TEODOR.firstName, lastName: TEODOR.lastName, ssn: TEODOR.ssn, address },
  box1: 52000,
  box2: 4800,
  box3: 52000,
  box4: 3224,
  box5: 52000,
  box6: 754,
};

/*
 * The lab equipment Nesune contributed on October 6, 2025, with its gain
 * recognized (no gain deferral method): a section 1245 property she used in a
 * consulting practice that closed in 2024. The partnership credited her capital
 * with its fair market value, $48,000.
 */
const equipmentSale: BusinessPropertySaleFactValue = {
  description: "Raman spectrometer and calibration bench",
  kind: "section_1245",
  dateAcquired: "2021-05-03",
  dateSold: "2025-10-06",
  grossSalesPrice: 48000,
  costOrOtherBasis: 40000,
  depreciationAllowed: 28000,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: NESUNE_USER_ID, taxYear: NESUNE_TAX_YEAR, suffix, value });

export const nesuneFacts: TaxFactRow[] = [
  idFact("name.first", NESUNE.firstName),
  idFact("name.last", NESUNE.lastName),
  idFact("ssn", NESUNE.ssn),
  idFact("dob", "07/09/1981"),
  idFact("address.street", NESUNE.street),
  idFact("address.apt", NESUNE.apt),
  idFact("address.city", NESUNE.city),
  idFact("address.state", NESUNE.state),
  idFact("address.zip", NESUNE.zip),
  idFact("occupation", "Optical engineer"),
  idFact("phone", "425-555-0138"),
  fact("identity", SPOUSE_KEYS.firstName, TEODOR.firstName, "Stated by Nesune."),
  fact("identity", SPOUSE_KEYS.lastName, TEODOR.lastName, "Stated by Nesune."),
  fact("identity", SPOUSE_KEYS.occupation, "Teacher", "Stated by Nesune."),
  fact("identity", SPOUSE_KEYS.ssn, TEODOR.ssn, "Teodor's W-2, box a."),
  fact("identity", SPOUSE_KEYS.dob, "02/17/1980", "Stated by Teodor."),
  fact("wages", makeW2FactKey("larkspur-optics"), nesuneW2, "W-2 from Larkspur Optics."),
  fact(
    "wages",
    makeW2FactKey("sammamish-valley-schools"),
    teodorW2,
    "W-2 from Sammamish Valley School District.",
  ),
  fact(
    "other",
    makeSection721cContributionFactKey("patent"),
    PATENT_CONTRIBUTION,
    "Stated by Nesune: the contribution agreement with Corvane Photonics Partners LP, gain deferral method applied.",
  ),
  fact(
    "other",
    makeSection721cContributionFactKey("equipment"),
    EQUIPMENT_CONTRIBUTION,
    "Stated by Nesune: the second contribution agreement, gain recognized.",
  ),
  fact(
    "other",
    makeBusinessPropertySaleFactKey("spectrometer"),
    equipmentSale,
    "Stated by Nesune: the contribution agreement's value and her depreciation records.",
  ),
  fact(
    "other",
    SECTION_1231_KEYS.nonrecapturedLosses,
    0,
    "Stated by Nesune: no net section 1231 loss in the five prior years.",
  ),
];
