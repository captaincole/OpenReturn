/*
 * A made-up single filer (README.md): every name and amount is invented. No
 * input documents: Form 3115 has no information return, so the farm, the
 * rental house and the three changes in accounting method are the
 * taxpayer's answers from the books and the change computations.
 */

import {
  makeAccountingMethodChangeFactKey,
  makeFarmFactKey,
  makeRentalFactKey,
  RENTAL_KEYS,
  type AccountingMethodChangeFactValue,
  type FarmFactValue,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const HADNAN_USER_ID = "hadnan-integration";
export const HADNAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const VERBAL = "verbal, 2026-11-29";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: HADNAN_USER_ID,
  taxYear: HADNAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const HADNAN = {
  firstName: "Hadnan",
  lastName: "Pellow",
  ssn: "400-00-3116",
  street: "9050 County Road 640",
  city: "Arcadia",
  state: "FL",
  zip: "34266",
};

export const FARM_KEY = makeFarmFactKey("pellow-ridge-cattle");
export const RENTAL_KEY = makeRentalFactKey("orange-street-house");

/*
 * The cattle farm keeps an inventory of its raised cattle, so it uses an
 * accrual method ("if you keep an inventory, you must use an accrual method",
 * irs-pub-225-2025::sec::accrual-method::b02). The herd at the end of 2025 is
 * valued the same as at its start. The stated amounts leave out every section
 * 481(a) adjustment: Form 3115 adds them (lines 43 and 32).
 */
const cattleFarm: FarmFactValue = {
  owner: "taxpayer",
  activity: "Cow-calf cattle ranch",
  code: "112111",
  accountingMethod: "accrual",
  inventory: { beginning: 120000, ending: 120000, method: "farm_price" },
  materiallyParticipated: true,
  paymentsRequire1099: true,
  filedRequired1099: true,
  productSales: 186000,
  expenses: {
    depreciation: 9800,
    feed: 41000,
    fertilizersAndLime: 6200,
    gasolineFuelAndOil: 8600,
    insurance: 4100,
    laborHired: 28000,
    repairs: 7400,
    taxes: 3300,
    utilities: 2400,
    veterinaryBreedingMedicine: 5200,
  },
  newDepreciableProperty: false,
  otherExpenses: [{ description: "Fence materials", amount: 1900 }],
  allInvestmentAtRisk: true,
};

/* A house in town, rented all year; its depreciation of earlier years was never claimed. */
const rentalHouse: RentalFactValue = {
  owner: "taxpayer",
  propertyType: "single_family",
  address: { street: "412 W Orange St", city: "Arcadia", state: "FL", zip: "34266" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 24000,
  expenses: {
    insurance: 1400,
    mortgageInterest: 6800,
    repairs: 1900,
    taxes: 3100,
    depreciationOrDepletion: 4000,
  },
  activeParticipation: true,
  allInvestmentAtRisk: true,
  qualifiedBusiness: false,
  tradeOrBusiness: false,
};

/* Every change answers these the same way unless it says otherwise. */
const common = {
  correspondenceByFaxOrEmail: false,
  ceasesTradeOrBusiness: false,
  underExamination: false,
  auditProtection: "yes",
  beforeAppealsOrCourt: false,
  // She made a change for the farm in 2023 (line 11a asks about the applicant, not one activity).
  priorChangeWithinFiveYears: true,
  // The three Forms 3115 are filed together: each is pending with the others (line 12).
  pendingRequest: true,
  proposedMethodInBooks: true,
  requestsConference: false,
  cutOffBasis: false,
  priorAdjustmentRemaining: 0,
  fullAdjustmentElection: "none",
  relatedPartyTransactions: false,
} satisfies Partial<AccountingMethodChangeFactValue>;

/* Lines 2 and 3 of Part I, for the two automatic changes. */
const automatic = {
  automatic: true,
  eligibilityRulesRestrict: false,
  allInformationProvided: true,
} satisfies Partial<AccountingMethodChangeFactValue>;

/*
 * Change 1, non-automatic: raised cattle valued by the farm-price method
 * instead of the unit-livestock-price method (Schedule D, Part II). A change
 * of unit-livestock-price classifications or prices needs IRS approval
 * (irs-pub-225-2025::sec::farm-inventory::b04), and no DCN lists it. Both
 * methods are "Other" on line 4a. The adjustment, $120,000 − $84,000, is
 * under $50,000, and she elects to take it all in 2025 (line 28).
 */
export const cattleInventory: AccountingMethodChangeFactValue = {
  ...common,
  activityKey: FARM_KEY,
  automatic: false,
  changeType: "other",
  otherChangeDescription:
    "Raised cattle valued by the farm-price method instead of the unit-livestock-price method",
  correspondenceByFaxOrEmail: true,
  grossReceipts: [212000, 198400, 187600],
  describedAsAutomatic: false,
  userFee: 6750,
  fullAdjustmentElection: "de_minimis",
  inventories: {
    subjectToSection263A: false,
    present: { identification: "specific_identification", valuation: "other" },
    proposed: { identification: "specific_identification", valuation: "other" },
    endingValuePresent: 84000,
    endingValueProposed: 120000,
    costOffsetMethod: false,
  },
};

/*
 * Change 2, DCN 7: depreciation of the farm's hay equipment (Schedule E).
 * The farm's 2021 return is under examination and its 2020 return is before
 * Appeals. A 2023 change still has $2,000 of its adjustment left, which this
 * change takes into 2025 (line 27).
 */
export const hayEquipment: AccountingMethodChangeFactValue = {
  ...common,
  activityKey: FARM_KEY,
  ...automatic,
  dcns: ["7"],
  changeType: "depreciation",
  underExamination: true,
  issueUnderConsideration: false,
  examiningAgent: { name: "P. Marsh", phone: "813-555-0173", taxYears: "2021" },
  copyToExaminingAgent: true,
  auditProtection: "both",
  auditProtectionCategories: ["120_day_window", "negative_adjustment"],
  examinationEndedOn: "2025-08-14",
  beforeAppealsOrCourt: true,
  issueBeforeAppeals: false,
  appealsContact: {
    appealsOfficer: true,
    counselForGovernment: false,
    name: "M. Tanaka",
    phone: "305-555-0161",
    taxYears: "2020",
  },
  copyToAppeals: true,
  priorChangeWithinFiveYears: true,
  priorAdjustmentRemaining: 2000,
  adjustmentComponents: [
    {
      description: "Depreciation allowable on the hay baler and rake, 2021 to 2024, not claimed",
      amount: -6500,
    },
  ],
  // The farm is not subject to section 263A (change 1, Schedule D line 3a), so nothing is capitalized (line 2: No).
  depreciation: {
    cladr: false,
    electionMade: "Election out of the special depreciation allowance, section 168(k)(7), for 2021",
    publicUtilityProperty: false,
  },
};

/* Change 3, DCN 7: depreciation of the rental house of 2022 to 2024, never claimed (Schedule E). No audit protection is claimed. */
export const houseDepreciation: AccountingMethodChangeFactValue = {
  ...common,
  activityKey: RENTAL_KEY,
  ...automatic,
  dcns: ["7"],
  changeType: "depreciation",
  auditProtection: "no",
  adjustmentComponents: [
    {
      description: "Depreciation allowable on 412 W Orange St, 2022 to 2024, not claimed",
      amount: -5200,
    },
  ],
  depreciation: { cladr: false, livedInBeforeRenting: false, publicUtilityProperty: false },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: HADNAN_USER_ID, taxYear: HADNAN_TAX_YEAR, suffix, value });

export const hadnanFacts: TaxFactRow[] = [
  idFact("name.first", HADNAN.firstName),
  idFact("name.last", HADNAN.lastName),
  idFact("ssn", HADNAN.ssn),
  idFact("dob", "11/02/1974"),
  idFact("address.street", HADNAN.street),
  idFact("address.city", HADNAN.city),
  idFact("address.state", HADNAN.state),
  idFact("address.zip", HADNAN.zip),
  idFact("occupation", "Rancher"),
  idFact("phone", "863-555-0148"),
  fact("self_employment", FARM_KEY, cattleFarm, `${VERBAL}: the farm's books.`),
  fact("rental", RENTAL_KEY, rentalHouse, `${VERBAL}: the rental's ledger.`),
  fact("rental", RENTAL_KEYS.paymentsRequire1099, false, `${VERBAL}: no payments to contractors.`),
  fact(
    "rental",
    RENTAL_KEYS.realEstateProfessional,
    false,
    `${VERBAL}: she works the ranch, not real estate.`,
  ),
  fact(
    "other",
    makeAccountingMethodChangeFactKey("cattle-inventory"),
    cattleInventory,
    `${VERBAL}: the herd count and the unit prices per head at December 31, 2024.`,
  ),
  fact(
    "other",
    makeAccountingMethodChangeFactKey("hay-equipment-depreciation"),
    hayEquipment,
    `${VERBAL}: the depreciation records and the examination and Appeals letters.`,
  ),
  fact(
    "other",
    makeAccountingMethodChangeFactKey("rental-house-depreciation"),
    houseDepreciation,
    `${VERBAL}: the closing statement of the house and the depreciation computation.`,
  ),
];
