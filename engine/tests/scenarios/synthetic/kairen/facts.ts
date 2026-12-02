/*
 * A made-up taxpayer (README.md): single, 67, a full-year California resident
 * who rents in Sacramento. A part-time W-2, a small bookkeeping business, a
 * California NOL carryover, two repealed solar credit carryovers, and AMT
 * adjustments from a trust and a partnership she holds. Every name, number and
 * address is invented. The AMT adjustments, the AMT NOL carryover, the
 * household credit answers and the renter's record are stated answers: no
 * official document holds them for the engine. The trust's and the
 * partnership's regular income, and the property tax refund's, are left out
 * on purpose: the engine has no California Schedule K-1, so the scenario
 * tests Schedule P (540) alone.
 */

import {
  CA_AMT_ADJUSTMENT_CATEGORY,
  CA_AMT_ADJUSTMENT_KEYS,
  CA_AMT_KEYS,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_HOUSEHOLD_CREDITS_CATEGORY,
  CA_HOUSEHOLD_CREDITS_KEY,
  CA_NOL_CATEGORY,
  CA_NOL_KEYS,
  CA_RENTERS_CREDIT_KEY,
  makeBusinessFactKey,
  makeCaRepealedCreditCarryoverFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type CaAmtiExclusionFactValue,
  type CaHouseholdCreditsFactValue,
  type CaNolCarryoverRow,
  type CaRentersCreditFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const KAIREN_USER_ID = "kairen-synthetic";
export const KAIREN_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";
const VERBAL = "Verbal, 2026-12-01";
const HOME = { line1: "2716 J St Apt 4", city: "Sacramento", state: "CA", zip: "95816" };
const TAXPAYER = { firstName: "Kairen", lastName: "Ashwick", ssn: "400-00-7540" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: KAIREN_USER_ID,
  taxYear: KAIREN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: KAIREN_USER_ID, taxYear: KAIREN_TAX_YEAR, suffix, value });

/* A part-time W-2 as a library archivist. */
const libraryW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Capitol Valley Library District",
  employerEin: "12-3457540",
  employerAddress: { line1: "828 I St", city: "Sacramento", state: "CA", zip: "95814" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 47000,
  box2: 3900,
  box3: 47000,
  box4: 2914,
  box5: 47000,
  box6: 682,
  box14: [{ label: "CA SDI", amount: 564 }],
  box15: "CA",
  box16: 47000,
  box17: 1350,
};

export const LEDGER_ID = "ashwick-ledger";
export const LEDGER_KEY = makeBusinessFactKey(LEDGER_ID);

/* A home bookkeeping service for neighborhood shops. */
const ledger: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Bookkeeping services",
  code: "541219",
  name: "Ashwick Ledger Services",
  address: { street: HOME.line1, city: HOME.city, state: HOME.state, zip: HOME.zip },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 14000,
  expenses: {
    advertising: 600,
    legalAndProfessional: 900,
    supplies: 1500,
    utilities: 1000,
  },
  specifiedService: true,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

/* Her 2024 FTB 3805V, Part III, column (h): a 2022 general NOL from a shop she closed. */
const nolCarryovers: CaNolCarryoverRow[] = [
  { yearOfLoss: 2022, type: "GEN", initialLoss: 9000, carryoverFrom2024: 3000 },
];

/*
 * Schedule P (540) Part I: the AMT adjustments from her records. Line 12 is
 * the Schedule K-1 (541) line 12a of a family trust; lines 8, 9, 11 and 13a to
 * 13k come from a partnership's AMT statement; line 13l is her own business's;
 * line 6 is a 2025 refund of real property tax she itemized in 2023. She is
 * not a qualified taxpayer (line 17 below), so the business adjustments stay
 * in Part I.
 */
const ADJUSTMENTS: Array<[keyof typeof CA_AMT_ADJUSTMENT_KEYS, number, string]> = [
  [
    "propertyTaxRefund",
    300,
    "a 2025 refund of 2023 real property tax on her former house, deducted on her 2023 Schedule CA (540)",
  ],
  ["postDepreciation", 4200, "the partnership's AMT statement: regular less ADS depreciation"],
  [
    "adjustedGainOrLoss",
    -1500,
    "the partnership's AMT statement: an equipment sale refigured with its AMT basis",
  ],
  ["passiveActivities", 6800, "the partnership's AMT passive income less the regular amount"],
  ["estateOrTrustBeneficiary", 140000, "Schedule K-1 (541) line 12a from the Ashwick Family Trust"],
  ["circulationExpenditures", 900, "the partnership's AMT statement"],
  ["depletion", 2400, "the partnership's AMT statement"],
  ["installmentSales", -700, "the partnership's AMT statement"],
  ["intangibleDrillingCosts", 3100, "the partnership's AMT statement"],
  ["longTermContracts", 1200, "the partnership's AMT statement"],
  ["lossLimitations", 800, "the partnership's AMT statement"],
  ["miningCosts", 1600, "the partnership's AMT statement"],
  ["patronsAdjustment", -400, "the partnership's AMT statement"],
  ["pollutionControlFacilities", 500, "the partnership's AMT statement"],
  ["researchAndExperimental", 1300, "the partnership's AMT statement"],
  ["taxShelterFarmActivities", 650, "the partnership's AMT statement"],
  ["relatedAdjustments", -350, "her IRC 179 and SE health items refigured with AMT income"],
];

/*
 * Line 17: her aggregate gross receipts count her Schedule C ($14,000) and
 * her 8% profit share of the partnership's $15,000,000 ($1,200,000)
 * (ca-540-sched-p-inst-2025::sec::g-alternative-minimum-taxable-income-amti-exclusion::b02).
 * At $1,214,000 she is not a qualified taxpayer, so line 17 is blank and the
 * business adjustments above stay in Part I. The business income she states
 * is her Schedule C figure; it does not reach the form.
 */
const exclusion: CaAmtiExclusionFactValue = {
  aggregateGrossReceipts: 1214000,
  businessTaxableIncome: 9293,
};

/* Section B1 line 14: head of household in 2024 for her mother, who died that year. */
const household: CaHouseholdCreditsFactValue = { seniorHeadOfHousehold: true };

/* Line 15: she rents her apartment all year; no one claimed a homeowner's exemption. */
const renters: CaRentersCreditFactValue = {
  paidRentHalfYear: true,
  exemptPropertyHalfYear: false,
  homeownersExemption: "none",
};

export const kairenFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "03/09/1958"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Sacramento"),
  idFact("occupation", "Archivist"),
  idFact("phone", "916-555-0754"),
  fact(
    "wages",
    makeW2FactKey("capitol-valley"),
    libraryW2,
    "W-2 from Capitol Valley Library District.",
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: Medicare all year.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: an independent business for California too.`,
  ),
  fact("self_employment", LEDGER_KEY, ledger, `${VERBAL}: the business's books.`),
  fact(
    CA_NOL_CATEGORY,
    CA_NOL_KEYS.priorYearCarryovers,
    nolCarryovers,
    `${VERBAL}: 2024 FTB 3805V, Part III, column (h).`,
  ),
  fact(
    CA_AMT_ADJUSTMENT_CATEGORY,
    CA_AMT_KEYS.nolCarryover,
    2000,
    `${VERBAL}: her 2022 FTB 3805V refigured with AMT amounts, less the AMT NOL used in 2023 and 2024.`,
  ),
  ...ADJUSTMENTS.map(([name, amount, source]) =>
    fact(CA_AMT_ADJUSTMENT_CATEGORY, CA_AMT_ADJUSTMENT_KEYS[name], amount, `${VERBAL}: ${source}.`),
  ),
  fact(
    CA_AMT_ADJUSTMENT_CATEGORY,
    CA_AMT_KEYS.amtiExclusion,
    exclusion,
    `${VERBAL}: Schedule C gross receipts plus her 8% share of the partnership's; her business's taxable income.`,
  ),
  fact(
    "state_local_tax",
    makeCaRepealedCreditCarryoverFactKey("180"),
    2400,
    `${VERBAL}: 2024 Schedule P (540), code 180, column (d): solar water heating on her former house, 1987.`,
  ),
  fact(
    "state_local_tax",
    makeCaRepealedCreditCarryoverFactKey("181"),
    1800,
    `${VERBAL}: 2024 Schedule P (540), code 181, column (d): solar panels on the duplex, 1986.`,
  ),
  fact(
    CA_HOUSEHOLD_CREDITS_CATEGORY,
    CA_HOUSEHOLD_CREDITS_KEY,
    household,
    `${VERBAL}: head of household in 2024 for her mother, who died in November 2024.`,
  ),
  fact("other", CA_RENTERS_CREDIT_KEY, renters, `${VERBAL}: the renter's credit record.`),
  fact(
    "other",
    CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer,
    false,
    `${VERBAL}: no one can claim her as a dependent.`,
  ),
];
