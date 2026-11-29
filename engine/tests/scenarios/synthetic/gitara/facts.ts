/*
 * Made-up taxpayer (README.md): a single full-year California resident in
 * Fresno who owns two low-income housing buildings outright and holds three
 * interests that pass the California low-income housing credit through on
 * Schedules K-1. Two of the entities also pass her College Access and
 * natural heritage credits. Every name, number and address is invented. The CTCAC
 * certificates and the K-1s are not in the engine: their amounts are her
 * answers, and the rental and K-1 income is left out, so this scenario tests
 * the credits.
 */

import {
  CA_COLLEGE_ACCESS_KEYS,
  CA_LOW_INCOME_HOUSING_KEYS,
  CA_MISC_DEDUCTION_KEYS,
  CA_NATURAL_HERITAGE_KEYS,
  RENTAL_KEYS,
  makeCaCollegeAccessPassThroughFactKey,
  makeCaLowIncomeHousingBuildingFactKey,
  makeCaLowIncomeHousingPassThroughFactKey,
  makeCaNaturalHeritagePassThroughFactKey,
  makeW2FactKey,
  type CaCollegeAccessPassThroughFactValue,
  type CaLowIncomeHousingBuildingFactValue,
  type CaLowIncomeHousingPassThroughFactValue,
  type CaNaturalHeritagePassThroughFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const GITARA_USER_ID = "gitara-synthetic";
export const GITARA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const HOME = { line1: "2716 Van Ness Boulevard", city: "Fresno", state: "CA", zip: "93704" };
const TAXPAYER = { firstName: "Gitara", lastName: "Moordale", ssn: "400-00-3521" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: GITARA_USER_ID,
  taxYear: GITARA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: GITARA_USER_ID, taxYear: GITARA_TAX_YEAR, suffix, value });

const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Central Valley Water Systems Inc",
  employerEin: "12-3803521",
  employerAddress: { line1: "1450 N Blackstone Ave", city: "Fresno", state: "CA", zip: "93703" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 420000,
  box2: 92000,
  box3: 176100,
  box4: 10918.2,
  box5: 420000,
  box6: 6090,
  box14: [{ label: "CA SDI", amount: 5040 }],
  box15: "CA",
  box16: 420000,
  box17: 36000,
};

/*
 * A new building, not federally subsidized, in its third credit year. Its
 * eligible basis fell when a federal grant was paid in 2025, so Part III
 * recomputes it, and line 20 is less than the certificate.
 */
const elmView: CaLowIncomeHousingBuildingFactValue = {
  buildingIdentificationNumber: "CA-23-04711",
  placedInService: "2023-06",
  certificateCredit: 36000,
  eligibleBasisDecreased: true,
  eligibleBasis: 450000,
  yearEnd: {
    lowIncomeUnits: 10,
    residentialUnits: 12,
    lowIncomeFloorSpace: 8000,
    residentialFloorSpace: 9200,
  },
  applicablePercentage: {
    allocation: "new_not_federally_subsidized",
    creditYear: 3,
    treasuryPercentage: 0.09,
  },
};

/* A federally subsidized building from the 2020 allocation, in its fourth (last) credit year. */
const cedarCourt: CaLowIncomeHousingBuildingFactValue = {
  buildingIdentificationNumber: "CA-22-08152",
  placedInService: "2022-03",
  certificateCredit: 15000,
  eligibleBasisDecreased: true,
  eligibleBasis: 600000,
  yearEnd: {
    lowIncomeUnits: 18,
    residentialUnits: 20,
    lowIncomeFloorSpace: 14000,
    residentialFloorSpace: 15000,
  },
  applicablePercentage: { allocation: "federally_subsidized_2020", creditYear: 4 },
};

const sierraVista: CaLowIncomeHousingPassThroughFactValue = {
  entityType: "s_corporation",
  entityName: "Sierra Vista Homes Inc",
  entityId: "4781521",
  buildingIdentificationNumber: "CA-19-03320",
  credit: 2400.4,
  passive: true,
  interestAcquiredBefore1990: false,
};

/* Her late aunt's trust; she says the trust's credit is not from a passive activity. */
const alderTrust: CaLowIncomeHousingPassThroughFactValue = {
  entityType: "estate_or_trust",
  entityName: "Alder Family Trust",
  entityId: "94-6203521",
  buildingIdentificationNumber: "CA-20-05904",
  credit: 1150.6,
  passive: false,
};

const kingsCanyon: CaLowIncomeHousingPassThroughFactValue = {
  entityType: "partnership",
  entityName: "Kings Canyon Housing Partners LP",
  entityId: "202110313521",
  buildingIdentificationNumber: "CA-23-01275",
  credit: 5300,
  passive: true,
  interestAcquiredBefore1990: false,
};

/* The S corporation also gave to the College Access Tax Credit Fund and passed her share through. */
const collegeAccess: CaCollegeAccessPassThroughFactValue = {
  entityName: "Sierra Vista Homes Inc",
  entityIdType: "ca_corporation_number",
  entityId: "4781521",
  credit: 1000,
};

/* The partnership gave an easement the Wildlife Conservation Board approved. */
const naturalHeritage: CaNaturalHeritagePassThroughFactValue = {
  entityName: "Kings Canyon Housing Partners LP",
  entityId: "202110313521",
  credit: 800,
};

export const gitaraFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "11/02/1971"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Fresno"),
  idFact("occupation", "Civil engineer"),
  idFact("phone", "559-555-0142"),
  fact("wages", makeW2FactKey("central-valley"), w2, "W-2 from Central Valley Water Systems Inc."),
  fact("other", CA_MISC_DEDUCTION_KEYS.investmentFees, 0, "Verbal: no investment fees."),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact("other", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
  fact(
    "rental",
    makeCaLowIncomeHousingBuildingFactKey("elm-view"),
    elmView,
    "CTCAC 3521A for Elm View Apartments, its 2025 rent roll and the grant letter.",
  ),
  fact(
    "rental",
    makeCaLowIncomeHousingBuildingFactKey("cedar-court"),
    cedarCourt,
    "CTCAC 3521A for Cedar Court, its 2025 rent roll and the cost certification.",
  ),
  fact(
    "rental",
    RENTAL_KEYS.realEstateProfessional,
    false,
    "Verbal: she works full time as an engineer.",
  ),
  fact(
    "state_local_tax",
    makeCaLowIncomeHousingPassThroughFactKey("sierra-vista"),
    sierraVista,
    "Schedule K-1 (100S) from Sierra Vista Homes Inc, line 13a and its statement.",
  ),
  fact(
    "state_local_tax",
    makeCaLowIncomeHousingPassThroughFactKey("alder-trust"),
    alderTrust,
    "Schedule K-1 (541) from the Alder Family Trust, line 13d and its statement.",
  ),
  fact(
    "state_local_tax",
    makeCaLowIncomeHousingPassThroughFactKey("kings-canyon"),
    kingsCanyon,
    "Schedule K-1 (565) from Kings Canyon Housing Partners LP, line 15b and its statement.",
  ),
  fact(
    "other",
    CA_LOW_INCOME_HOUSING_KEYS.carryover,
    4000,
    "Verbal, from her 2024 FTB 3521 line 13.",
  ),
  fact(
    "state_local_tax",
    makeCaCollegeAccessPassThroughFactKey("sierra-vista"),
    collegeAccess,
    "Schedule K-1 (100S) from Sierra Vista Homes Inc, credits line and its statement.",
  ),
  fact("other", CA_COLLEGE_ACCESS_KEYS.carryover, 0, "Verbal: no FTB 3592 carryover from 2024."),
  fact(
    "state_local_tax",
    makeCaNaturalHeritagePassThroughFactKey("kings-canyon"),
    naturalHeritage,
    "Schedule K-1 (565) from Kings Canyon Housing Partners LP, credits line and its statement.",
  ),
  fact("other", CA_NATURAL_HERITAGE_KEYS.carryover, 0, "Verbal: no FTB 3503 carryover from 2024."),
];
