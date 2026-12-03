/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the boxes as the W-2, the 1099-INT and the Form
 * 3921 would print them, and her answers. The minimum tax adjustments, their
 * California parts, the household credit answers and the renter's record are
 * stated answers: no official document holds them.
 */

import {
  AMT_KEYS,
  CA_AMT_ADJUSTMENT_CATEGORY,
  CA_AMT_ADJUSTMENT_KEYS,
  CA_AMT_CALIFORNIA_ADJUSTMENT_KEYS,
  CA_AMT_CALIFORNIA_CATEGORY,
  CA_AMT_CALIFORNIA_KEYS,
  CA_AMT_KEYS,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  CA_HOUSEHOLD_CREDITS_CATEGORY,
  CA_HOUSEHOLD_CREDITS_KEY,
  CA_RENTERS_CREDIT_KEY,
  CA_RESIDENCY_FACT_KEYS,
  caCaliforniaAmountKey,
  makeBusinessFactKey,
  makeInterestFactKey,
  makeIsoExerciseFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type CaAmtCaliforniaAdjustmentName,
  type CaAmtiExclusionFactValue,
  type CaHouseholdCreditsFactValue,
  type CaRentersCreditFactValue,
  type CaResidencyFactValue,
  type InterestFactValue,
  type IsoExerciseFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const MAYAM_USER_ID = "mayam-integration";
export const MAYAM_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-02T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MAYAM_USER_ID,
  taxYear: MAYAM_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const MAYAM = {
  firstName: "Mayam",
  lastName: "Torvelle",
  ssn: "400-00-7302",
  street: "915 Lakeridge Terrace",
  city: "Reno",
  state: "NV",
  zip: "89519",
};

const address = { line1: MAYAM.street, city: MAYAM.city, state: MAYAM.state, zip: MAYAM.zip };

/* January to July, while she lived in Sacramento: a part-time design job. */
const deltaBendW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Delta Bend Design Studio Inc",
  employerEin: "00-0007302",
  employerAddress: { line1: "1200 J Street", city: "Sacramento", state: "CA", zip: "95814" },
  employee: { firstName: MAYAM.firstName, lastName: MAYAM.lastName, ssn: MAYAM.ssn, address },
  box1: 21000,
  box2: 1500,
  box3: 21000,
  box4: 1302,
  box5: 21000,
  box6: 304.5,
  box15: "CA",
  box16: 21000,
  box17: 420,
};

const savingsInterest: InterestFactValue = { payerName: "Capitol Mutual Credit Union", box1: 1800 };

/* The options she exercised in March, while a California resident, and still held at year end. */
const isoExercise: IsoExerciseFactValue = {
  employerName: "Delta Bend Design Studio Inc",
  employerTin: "00-0007302",
  box1: "02/01/2022",
  box2: "03/14/2025",
  box3: 5,
  box4: 35,
  box5: 4000,
};

const INTERIORS_ID = "torvelle-interiors";

/* Her interior design practice, in Sacramento and then in Reno. */
const interiors: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Interior design",
  code: "541410",
  name: "Torvelle Interiors",
  address: { street: MAYAM.street, city: MAYAM.city, state: MAYAM.state, zip: MAYAM.zip },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 46_000,
  expenses: {
    supplies: 7_000,
    travel: 3_000,
    office: 2_500,
    insurance: 2_000,
    utilities: 1_500,
  },
  specifiedService: false,
};

/*
 * Part I line 17: not a qualified taxpayer. The $1,000,000 test counts the
 * receipts of every trade or business she owns or has an interest in
 * (ca-540nr-sched-p-inst-2025::sec::g-alternative-minimum-taxable-income-amti-exclusion::b01,
 * ::b02): her practice's $46,000 and her $1,300,000 proportional share of the
 * receipts of her three partnerships. So line 17 is blank and her business
 * adjustments stay in Part I and line 29 (::b04). The business's taxable
 * income is the $30,000 profit less the $2,119 deduction for half of the
 * self-employment tax.
 */
const amtiExclusion: CaAmtiExclusionFactValue = {
  aggregateGrossReceipts: 1_346_000,
  businessTaxableIncome: 27_881,
};

/* Part I: she moved from Sacramento to Reno on August 1, 2025. */
const residency: CaResidencyFactValue = {
  residency: "part_year_resident",
  domicileState: "NV",
  becameNonresident: { state: "NV", date: "08/01/2025" },
  daysInCalifornia: 212,
  ownedCaliforniaProperty: false,
  priorResidency: { begin: "05/01/2016", end: "12/31/2024" },
};

/*
 * The Part I adjustments (all income) and their California parts (lines 29b,
 * 29c, 29e to 29r), as her preparer figured them from her investment records:
 * royalty and drilling interests, a limited partnership, a trust, an
 * installment note and a farm partnership. Amounts are whole dollars with the
 * sign of the line.
 */
const ADJUSTMENTS: Array<[CaAmtCaliforniaAdjustmentName, number, number, string]> = [
  ["postDepreciation", 1_800, 1_200, "depreciation on the Sacramento rental equipment"],
  ["adjustedGainOrLoss", -900, -900, "the AMT basis of equipment sold in May"],
  ["passiveActivities", 2_500, 1_000, "the limited partnership's AMT loss"],
  ["estateOrTrustBeneficiary", 1_400, 1_400, "Schedule K-1 (541) line 12a of her aunt's trust"],
  ["circulationExpenditures", 300, 300, "a newsletter she publishes"],
  ["depletion", 1_100, 400, "royalty interests"],
  ["installmentSales", 2_000, 2_000, "the note from the 2023 sale of a lot in Davis"],
  ["intangibleDrillingCosts", 1_600, 600, "drilling interests"],
  ["longTermContracts", -500, -500, "a design contract on the completed-contract method"],
  ["lossLimitations", 700, 700, "the at-risk loss of the partnership"],
  ["miningCosts", 450, 150, "a gravel pit interest"],
  ["patronsAdjustment", 250, 250, "a farm cooperative's patronage dividend"],
  ["pollutionControlFacilities", 350, 350, "the partnership's filter plant"],
  ["researchAndExperimental", 800, 800, "the partnership's research costs"],
  ["taxShelterFarmActivities", 600, 600, "the almond orchard partnership"],
  ["relatedAdjustments", -400, -400, "the related section 179 adjustment"],
];

/* Section B1 line 12: unmarried, her son's main home for 182 days under the custody decree. */
const household: CaHouseholdCreditsFactValue = { jointCustodyHeadOfHousehold: true };

/* Line 15: she rented her Sacramento apartment January to July; no homeowner's exemption. */
const renters: CaRentersCreditFactValue = {
  paidRentHalfYear: true,
  exemptPropertyHalfYear: false,
  homeownersExemption: "none",
  // Question 11: she lived in her rented Sacramento apartment January to July.
  californiaResidentRentalMonths: 7,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MAYAM_USER_ID, taxYear: MAYAM_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-12-02";

const identity: TaxFactRow[] = [
  idFact("name.first", MAYAM.firstName),
  idFact("name.last", MAYAM.lastName),
  idFact("ssn", MAYAM.ssn),
  idFact("dob", "04/09/1979"),
  idFact("address.street", MAYAM.street),
  idFact("address.city", MAYAM.city),
  idFact("address.state", MAYAM.state),
  idFact("address.zip", MAYAM.zip),
  idFact("occupation", "Interior designer"),
  idFact("phone", "775-555-0173"),
];

const documents: TaxFactRow[] = [
  fact("wages", makeW2FactKey("delta-bend"), deltaBendW2, "W-2 from Delta Bend Design Studio Inc."),
  fact(
    "investment_income",
    makeInterestFactKey("capitol-mutual"),
    savingsInterest,
    "1099-INT from Capitol Mutual Credit Union.",
  ),
  fact(
    "other",
    makeIsoExerciseFactKey("delta-bend", "2025-03-14"),
    isoExercise,
    "Form 3921 from Delta Bend Design Studio Inc.",
  ),
];

const business: TaxFactRow[] = [
  fact("self_employment", makeBusinessFactKey(INTERIORS_ID), interiors, `${VERBAL}: her books.`),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: self-employed for California too.`,
  ),
];

const minimumTax: TaxFactRow[] = [
  fact("other", AMT_KEYS.isoSharesHeldAtYearEnd, true, `${VERBAL}: she still holds the shares.`),
  fact(
    "other",
    AMT_KEYS.isoVestedNothingPaid,
    true,
    `${VERBAL}: the shares were vested when she exercised, and she paid nothing for the options.`,
  ),
  fact(
    CA_AMT_ADJUSTMENT_CATEGORY,
    CA_AMT_KEYS.amtiExclusion,
    amtiExclusion,
    `${VERBAL}: her practice's receipts of $46,000 and her share of her partnerships' receipts, $1,300,000.`,
  ),
  ...ADJUSTMENTS.map(([name, all, , source]) =>
    fact(CA_AMT_ADJUSTMENT_CATEGORY, CA_AMT_ADJUSTMENT_KEYS[name], all, `${VERBAL}: ${source}.`),
  ),
  ...ADJUSTMENTS.map(([name, , california, source]) =>
    fact(
      CA_AMT_CALIFORNIA_CATEGORY,
      CA_AMT_CALIFORNIA_ADJUSTMENT_KEYS[name],
      california,
      `${VERBAL}: the part of ${source} from January to July or from California sources.`,
    ),
  ),
  /* Line 29d: the March exercise was while she was a resident. */
  fact(
    CA_AMT_CALIFORNIA_CATEGORY,
    CA_AMT_CALIFORNIA_KEYS.isoExerciseSpread,
    120000,
    `${VERBAL}: she exercised in March, while she lived in Sacramento: all of the spread.`,
  ),
];

const answers: TaxFactRow[] = [
  fact(
    "health_coverage",
    "health_coverage.full_year_mec",
    true,
    `${VERBAL}: a marketplace plan all year.`,
  ),
  fact(
    "identity",
    CA_RESIDENCY_FACT_KEYS.taxpayer,
    residency,
    `${VERBAL}: the move and the dates.`,
  ),
  fact(
    CA_HOUSEHOLD_CREDITS_CATEGORY,
    CA_HOUSEHOLD_CREDITS_KEY,
    household,
    `${VERBAL}: divorced; her son lived with her 182 days under the custody decree, and she paid the household's costs.`,
  ),
  fact(
    "other",
    CA_RENTERS_CREDIT_KEY,
    renters,
    `${VERBAL}: the renter's credit record; she lived in her rented Sacramento apartment January to July.`,
  ),
  fact(
    "other",
    CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer,
    false,
    `${VERBAL}: no one can claim her as a dependent.`,
  ),
  /* Column E: what she earned or received while a California resident (Schedule CA (540NR)). */
  fact(
    "state_local_tax",
    caCaliforniaAmountKey("1a"),
    21000,
    `${VERBAL}: all of the Delta Bend wages, paid while she lived in Sacramento.`,
  ),
  fact(
    "state_local_tax",
    caCaliforniaAmountKey("2b"),
    1050,
    `${VERBAL}: the interest credited January to July (her statements).`,
  ),
  fact(
    "state_local_tax",
    caCaliforniaAmountKey("b3"),
    17500,
    `${VERBAL}: the practice's profit from January to July.`,
  ),
  fact(
    "state_local_tax",
    caCaliforniaAmountKey("c15"),
    1236,
    `${VERBAL}: the same share of the self-employment tax deduction, 17,500 / 30,000 of $2,119.`,
  ),
];

export const mayamFacts: TaxFactRow[] = [
  ...identity,
  ...documents,
  ...business,
  ...minimumTax,
  ...answers,
];
