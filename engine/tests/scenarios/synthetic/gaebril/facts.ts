/*
 * A made-up single filer (README.md): every name and amount is invented. No
 * input documents: Form 3115 has no information return, so the business and
 * the three changes in accounting method are the taxpayer's answers from the
 * books and the change computations.
 */

import {
  makeAccountingMethodChangeFactKey,
  makeBusinessFactKey,
  type AccountingMethodChangeFactValue,
  type BusinessFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const GAEBRIL_USER_ID = "gaebril-integration";
export const GAEBRIL_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const VERBAL = "verbal, 2026-11-29";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: GAEBRIL_USER_ID,
  taxYear: GAEBRIL_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const GAEBRIL = {
  firstName: "Gaebril",
  lastName: "Varnell",
  ssn: "400-00-3115",
  street: "2208 Kessler Parkway",
  city: "Dallas",
  state: "TX",
  zip: "75208",
};

export const BUSINESS_KEY = makeBusinessFactKey("varnell-sign-works");

/*
 * The sign business: custom signs built and installed under contracts. It
 * moves to an accrual method for 2025 (line F). The stated amounts leave out
 * every section 481(a) adjustment: Form 3115 adds them (line 6, Part V).
 */
const signBusiness: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Custom sign fabrication and installation",
  code: "238990",
  name: "Varnell Sign Works",
  ein: "00-0003115",
  address: { street: "4411 Irving Boulevard", city: "Dallas", state: "TX", zip: "75247" },
  accountingMethod: "accrual",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: true,
  filedRequired1099: true,
  sellsGoods: false,
  grossReceipts: 412000,
  expenses: {
    advertising: 3200,
    contractLabor: 46000,
    depreciation: 12500,
    insurance: 7800,
    legalAndProfessional: 4400,
    office: 2100,
    rentOtherProperty: 24000,
    supplies: 61300,
    taxesAndLicenses: 3900,
    utilities: 5600,
    wages: 98000,
  },
  otherExpenses: [{ description: "Sign permits", amount: 1850 }],
  allInvestmentAtRisk: true,
  specifiedService: false,
  w2WagesPaid: 98000,
  qualifiedPropertyUbia: 0,
};

/* Every change answers these the same way unless it says otherwise. */
const common = {
  activityKey: BUSINESS_KEY,
  correspondenceByFaxOrEmail: false,
  ceasesTradeOrBusiness: false,
  underExamination: false,
  auditProtection: "yes",
  beforeAppealsOrCourt: false,
  priorChangeWithinFiveYears: false,
  // The three Forms 3115 are filed together: each is pending with the others (line 12).
  pendingRequest: true,
  proposedMethodInBooks: true,
  requestsConference: false,
  cutOffBasis: false,
  priorAdjustmentRemaining: 0,
  fullAdjustmentElection: "none",
  relatedPartyTransactions: false,
} satisfies Partial<AccountingMethodChangeFactValue>;

/* Change 1, DCN 122: the overall cash method to an overall accrual method (Schedule A). */
export const toAccrual: AccountingMethodChangeFactValue = {
  ...common,
  automatic: true,
  dcns: ["122"],
  eligibilityRulesRestrict: false,
  allInformationProvided: true,
  grossReceipts: [398000, 371500, 344250],
  overallMethod: {
    presentMethod: "cash",
    proposedMethod: "accrual",
    incomeAccruedNotReceived: 71500,
    incomeReceivedBeforeEarned: -6000,
    expensesAccruedNotPaid: -18200,
    prepaidExpensesDeducted: 4300,
    suppliesOnHand: 2400,
    other: { description: "Retainage receivable on completed jobs", amount: 6000 },
    recurringItemException: true,
  },
};

/* Change 2, DCN 7: depreciation of the 2022 box truck that was never claimed (Schedule E). */
export const truckDepreciation: AccountingMethodChangeFactValue = {
  ...common,
  automatic: true,
  dcns: ["7"],
  changeType: "depreciation",
  eligibilityRulesRestrict: false,
  allInformationProvided: true,
  adjustmentComponents: [
    {
      description: "Depreciation allowable on the 2022 box truck, 2022 to 2024, not claimed",
      amount: -8400,
    },
  ],
  depreciation: { cladr: false, publicUtilityProperty: false },
};

/*
 * Change 3, non-automatic: how indirect costs are allocated to long-term
 * contracts (Schedule D, Parts I and III). The business is under examination
 * for 2022 and 2023; the method is not before the director, so the positive
 * adjustment keeps the 4-year period. A CPA is the contact person.
 */
export const contractCosts: AccountingMethodChangeFactValue = {
  ...common,
  automatic: false,
  changeType: "other",
  otherChangeDescription:
    "Allocation of indirect costs to long-term construction contracts, section 460",
  correspondenceByFaxOrEmail: true,
  representative: { name: "Linnea Okafor, CPA", phone: "214-555-0142" },
  underExamination: true,
  issueUnderConsideration: false,
  examiningAgent: { name: "R. Delgado", phone: "214-555-0187", taxYears: "2022, 2023" },
  copyToExaminingAgent: true,
  auditProtectionCategories: ["method_not_before_director"],
  requestsConference: true,
  grossReceipts: [398000, 371500, 344250, 329900],
  describedAsAutomatic: false,
  userFee: 6750,
  adjustmentComponents: [
    {
      description: "Indirect costs allocated to contracts in progress at January 1, 2025",
      amount: 15000,
    },
    { description: "Bidding costs capitalized to contracts in progress", amount: -3000 },
  ],
  longTermContracts: {
    areLongTermContracts: true,
    allQualifyForExemption: true,
    percentageOfCompletionCostToCost: false,
    exemptContractPercentageOfCompletion: true,
    manufacturingContracts: false,
    costPlusContracts: false,
    federalContracts: false,
  },
  costAllocation: {
    sectionB: {
      1: { present: "included", proposed: "included" },
      2: { present: "included", proposed: "included" },
      3: { proposed: "included" },
      4: { present: "not_incurred", proposed: "not_incurred" },
      5: { present: "not_incurred", proposed: "not_incurred" },
      6: { proposed: "included" },
      7: { present: "included", proposed: "included" },
      11: { proposed: "included" },
      13: { proposed: "included" },
      15: { proposed: "included" },
      22: { present: "included", proposed: "included" },
      26: { present: "not_incurred", proposed: "not_incurred" },
    },
    sectionC: {
      3: { present: "included" },
      4: { present: "included" },
    },
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: GAEBRIL_USER_ID, taxYear: GAEBRIL_TAX_YEAR, suffix, value });

export const gaebrilFacts: TaxFactRow[] = [
  idFact("name.first", GAEBRIL.firstName),
  idFact("name.last", GAEBRIL.lastName),
  idFact("ssn", GAEBRIL.ssn),
  idFact("dob", "03/22/1981"),
  idFact("address.street", GAEBRIL.street),
  idFact("address.city", GAEBRIL.city),
  idFact("address.state", GAEBRIL.state),
  idFact("address.zip", GAEBRIL.zip),
  idFact("occupation", "Sign contractor"),
  idFact("phone", "214-555-0129"),
  fact("self_employment", BUSINESS_KEY, signBusiness, `${VERBAL}: the business's books.`),
  fact(
    "other",
    makeAccountingMethodChangeFactKey("cash-to-accrual"),
    toAccrual,
    `${VERBAL}: the 2024 balance sheet and the CPA's section 481(a) computation.`,
  ),
  fact(
    "other",
    makeAccountingMethodChangeFactKey("box-truck-depreciation"),
    truckDepreciation,
    `${VERBAL}: the depreciation records of the box truck.`,
  ),
  fact(
    "other",
    makeAccountingMethodChangeFactKey("contract-cost-allocation"),
    contractCosts,
    `${VERBAL}: the CPA's cost allocation study and the examination letters.`,
  ),
];
