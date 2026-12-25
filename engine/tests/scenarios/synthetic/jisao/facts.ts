/*
 * Made-up taxpayer (README.md): a single full-year California resident in
 * Oakland whose Schedule CA (540) holds the California differences the
 * taxpayer states (facts/kinds/caScheduleCaAdjustments.ts) next to the ones
 * the engine figures. Every name, number and address is invented.
 */

import {
  CA_HSA_EARNINGS_KEYS,
  CA_MISC_DEDUCTION_KEYS,
  CA_SCHEDULE_CA_LINE_27_KEY,
  CA_SCHEDULE_CA_TEXT_KEYS,
  GAMBLING_KEYS,
  HSA_COVERAGE_KEYS,
  ITEMIZED_OTHER_KEYS,
  MORTGAGE_KEYS,
  OTHER_INCOME_KEYS,
  caScheduleCaAdditionKey,
  caScheduleCaSubtractionKey,
  makeGamblingWinningsFactKey,
  makeHsaDistributionFactKey,
  makeInterestFactKey,
  makeW2FactKey,
  type GamblingWinningsFactValue,
  type HsaDistributionFactValue,
  type InterestFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const JISAO_USER_ID = "jisao-synthetic";
export const JISAO_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";
const HOME = { line1: "2716 Lakeshore Terrace", city: "Oakland", state: "CA", zip: "94610" };
const TAXPAYER = { firstName: "Jisao", lastName: "Merrow", ssn: "400-00-0733" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: JISAO_USER_ID,
  taxYear: JISAO_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: JISAO_USER_ID, taxYear: JISAO_TAX_YEAR, suffix, value });

/* One W-2; box 12 code W is the employer's HSA contribution (California wages). */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Brightwater Analytics Inc",
  employerEin: "12-3450733",
  employerAddress: { line1: "1 Harbor Point", city: "Oakland", state: "CA", zip: "94607" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 168000,
  box2: 29800,
  box3: 168000,
  box4: 10416,
  box5: 168000,
  box6: 2436,
  box12: [{ code: "W", amount: 1500 }],
  box14: [{ label: "CA SDI", amount: 2016 }],
  box15: "CA",
  box16: 168000,
  box17: 11800,
};

/* Savings interest from a credit union. */
const savings: InterestFactValue = { payerName: "Estuary Federal Credit Union", box1: 1250 };
/* Treasury notes held at TreasuryDirect: box 3, taxed federally, not by California. */
const treasury: InterestFactValue = { payerName: "U.S. Treasury (TreasuryDirect)", box3: 1800 };
/* Municipal bonds at a broker: box 8. $600 of it is from Oregon bonds (her answer). */
const municipal: InterestFactValue = { payerName: "Bayline Securities LLC", box8: 900 };

/* A California State Lottery scratcher prize. */
const lottery: GamblingWinningsFactValue = {
  payerName: "California State Lottery",
  payerTin: "68-0000733",
  box1: 1500,
  box2: "2025-04-19",
  box3: "Scratchers",
  box13: "CA",
};

/* Her HSA paid $2,400 of medical bills. */
const hsaDistribution: HsaDistributionFactValue = {
  payerName: "Redwood HSA Trust",
  payerTin: "00-0000733",
  box1: 2400,
  box3: "1",
  box5: "HSA",
};

const identity: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "02/11/1983"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Alameda"),
  idFact("occupation", "Data engineer"),
  idFact("phone", "510-555-0733"),
];

const documents: TaxFactRow[] = [
  fact("wages", makeW2FactKey("brightwater"), w2, "W-2 from Brightwater Analytics Inc."),
  fact("investment_income", makeInterestFactKey("estuary-fcu"), savings, "1099-INT, Estuary FCU."),
  fact(
    "investment_income",
    makeInterestFactKey("treasury-direct"),
    treasury,
    "1099-INT, Treasury.",
  ),
  fact("investment_income", makeInterestFactKey("bayline"), municipal, "1099-INT, Bayline."),
  fact(
    "other",
    makeGamblingWinningsFactKey("ca-lottery", "2025-04-19"),
    lottery,
    "W-2G from the California State Lottery.",
  ),
  fact(
    "hsa",
    makeHsaDistributionFactKey("redwood-hsa", "code-1"),
    hsaDistribution,
    "1099-SA from Redwood HSA Trust.",
  ),
  fact("mortgage", MORTGAGE_KEYS.interestForm1098, 16200, "Form 1098 from Alder Bank, box 1."),
  fact(
    "mortgage",
    MORTGAGE_KEYS.outstandingPrincipalForm1098,
    540000,
    "Form 1098 from Alder Bank, box 2.",
  ),
  fact("mortgage", MORTGAGE_KEYS.originationDateForm1098, "03/10/2018", "Form 1098, box 3."),
];

const answers: TaxFactRow[] = [
  fact("other", GAMBLING_KEYS.winningsNotOnW2G, 500, "Verbal: a weekend in Reno, no W-2G."),
  fact("other", GAMBLING_KEYS.losses, 800, "Verbal: $300 of lottery tickets, $500 in Reno."),
  fact("other", OTHER_INCOME_KEYS.alimonyReceived, 12000, "Verbal: $1,000 a month."),
  fact(
    "other",
    OTHER_INCOME_KEYS.alimonyReceivedAgreementDate,
    "2020-06-15",
    "Verbal: the divorce agreement was signed June 15, 2020.",
  ),
  fact("hsa", HSA_COVERAGE_KEYS.coverageType, "self-only", "Verbal: HDHP self-only coverage."),
  fact("hsa", HSA_COVERAGE_KEYS.coverageMonths, 12, "Verbal: covered all 12 months."),
  fact("hsa", HSA_COVERAGE_KEYS.ownContributions, 0, "Verbal: only the employer contributed."),
  fact("hsa", HSA_COVERAGE_KEYS.distributionsAllQualified, true, "Verbal: all medical bills."),
  fact(
    "state_local_tax",
    CA_HSA_EARNINGS_KEYS.taxpayer,
    { interest: 0, dividends: 0 },
    "Verbal: the HSA is cash and earned nothing in 2025.",
  ),
  fact("medical", "medical.expenses_total", 14000, "Verbal: bills not paid from the HSA."),
  fact("state_local_tax", "state_local_tax.real_estate", 8400, "Alameda County tax bill."),
  fact("state_local_tax", "state_local_tax.personal_property", 0, "Verbal: none."),
  fact("state_local_tax", ITEMIZED_OTHER_KEYS.otherTaxes, 350, "Verbal: Japanese income tax."),
  fact(
    "state_local_tax",
    ITEMIZED_OTHER_KEYS.otherTaxesDescription,
    "Foreign income tax",
    "Verbal: deducted, not taken as a credit.",
  ),
  fact("charitable", "charitable.cash", 3500, "Food bank and library statements."),
  fact("charitable", "charitable.noncash", 0, "Verbal: none."),
  fact("charitable", "charitable.carryover", 1000, "Verbal: 2024 federal carryover."),
  fact(
    "charitable",
    "charitable.carryover_from_form_8283_gift",
    false,
    "Verbal: the carryover is from cash gifts; no Form 8283.",
  ),
  fact(
    "state_local_tax",
    "state_local_tax.estimated_payments",
    0,
    "Verbal: no state or local estimated tax paid in 2025.",
  ),
  fact(
    "state_local_tax",
    "state_local_tax.prior_year_balance_paid",
    0,
    "Verbal: no earlier year's state or local tax paid in 2025.",
  ),
  fact(
    "charitable",
    "charitable.all_to_fifty_percent_organizations",
    true,
    "Verbal: every gift went to a public charity, church or government unit.",
  ),
  fact("other", CA_MISC_DEDUCTION_KEYS.investmentFees, 1200, "Bayline advisory fee statement."),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
  fact("other", "use_tax.owed_amount", 0, "Verbal: no out-of-state purchases."),
];

/* The California differences she states (facts/kinds/caScheduleCaAdjustments.ts). */
const californiaAnswers: TaxFactRow[] = [
  fact(
    "state_local_tax",
    caScheduleCaAdditionKey("2b"),
    { amount: 600, taxExemptInterest: 900 },
    "Verbal: the Oregon bond part of the Bayline box 8 interest.",
  ),
  fact(
    "state_local_tax",
    caScheduleCaSubtractionKey("b8b"),
    1500,
    "W-2G: the California State Lottery prize.",
  ),
  fact(
    "state_local_tax",
    caScheduleCaSubtractionKey("p2_6"),
    350,
    "Verbal: all of Schedule A line 6 is foreign income tax.",
  ),
  fact(
    "state_local_tax",
    caScheduleCaAdditionKey("p2_6"),
    1100,
    "Verbal: property tax on a cottage in Hokkaido.",
  ),
  fact(
    "state_local_tax",
    caScheduleCaAdditionKey("p2_13"),
    400,
    "Verbal: her 2024 California carryover was $1,400, the federal $1,000.",
  ),
  fact(
    "state_local_tax",
    caScheduleCaSubtractionKey("p2_16"),
    300,
    "Verbal: California lottery tickets in her gambling losses.",
  ),
  fact(
    "other",
    CA_MISC_DEDUCTION_KEYS.unreimbursedEmployeeExpenses,
    2600,
    "Verbal: Form 2106 line 10 with California amounts (home office equipment, travel).",
  ),
  fact("other", CA_MISC_DEDUCTION_KEYS.taxPreparationFees, 450, "Preparer's invoice."),
  fact("state_local_tax", CA_SCHEDULE_CA_LINE_27_KEY, 380, "PG&E on-bill loan statement."),
  fact(
    "state_local_tax",
    CA_SCHEDULE_CA_TEXT_KEYS.line27Description,
    "Utility loan interest",
    "Verbal: heat pump financed by PG&E.",
  ),
];

export const jisaoFacts: TaxFactRow[] = [
  ...identity,
  ...documents,
  ...answers,
  ...californiaAnswers,
];
