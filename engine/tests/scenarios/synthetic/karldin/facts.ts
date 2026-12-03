/*
 * Made-up taxpayer (README.md): a single full-year California resident in San
 * Jose, a sales executive paid two large bonuses, one in March and one in
 * December. Every name, number and address is invented. The estimated tax
 * answers (payment dates, the withholding by period, the period amounts of
 * the annualized method, the waiver) have no document: they are her answers.
 */

import {
  CA_ESTIMATED_TAX_PENALTY_KEYS,
  CA_MISC_DEDUCTION_KEYS,
  CA_PAYMENT_KEYS,
  MORTGAGE_KEYS,
  PRIOR_YEAR_KEYS,
  makeCaAnnualizedPeriodFactKey,
  makeCaEstimatedTaxPaymentFactKey,
  makeOtherStateTaxFactKey,
  makeW2FactKey,
  type CaAnnualizedPeriodFactValue,
  type CaDatedAmountFactValue,
  type CaEstimatedTaxWaiverFactValue,
  type CaUnevenWithholdingFactValue,
  type OtherStateTaxFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const KARLDIN_USER_ID = "karldin-synthetic";
export const KARLDIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";
const HOME = { line1: "2290 Quintara Ridge Ct", city: "San Jose", state: "CA", zip: "95120" };
const TAXPAYER = { firstName: "Karldin", lastName: "Ostervald", ssn: "400-00-5805" };
const VERBAL = "Verbal";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: KARLDIN_USER_ID,
  taxYear: KARLDIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: KARLDIN_USER_ID, taxYear: KARLDIN_TAX_YEAR, suffix, value });

/*
 * Salary $40,000 a month, paid twice a month, and three bonuses: $200,000 in
 * March, $170,000 in May and $900,000 in December. California withheld $1,250
 * from each salary payment and 6.6% of each bonus ($13,200, $11,220, $59,400).
 */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Halverd Cloud Systems Inc",
  employerEin: "12-3455805",
  employerAddress: { line1: "75 Almaden Blvd", city: "San Jose", state: "CA", zip: "95113" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 1750000,
  box2: 560000,
  box3: 176100,
  box4: 10918,
  box5: 1750000,
  box6: 25375,
  box14: [{ label: "CA SDI", amount: 21000 }],
  box15: "CA",
  box16: 1750000,
  box17: 113820,
};

/*
 * Part I line 3, withheld by each date: 7 salary payments and the March bonus
 * by April 15; 4 payments and the May bonus by June 15; 6 payments by
 * September 15; 7 payments and the December bonus by January 15.
 */
const unevenWithholding: CaUnevenWithholdingFactValue = {
  april15: 21950,
  june15: 16220,
  september15: 7500,
  january15: 68150,
};

/*
 * Part III columns (a) to (c), cumulative from January 1: salary to date plus
 * the bonuses paid by then; itemized deductions paid to date (mortgage
 * interest, the April property tax installment, gifts). The New York credit
 * is for the July workdays, so it counts from column (c).
 */
const periods: Record<"a" | "b" | "c", CaAnnualizedPeriodFactValue> = {
  a: { californiaAgi: 320000, federalAgi: 320000, itemizedDeductions: 9500 },
  b: { californiaAgi: 570000, federalAgi: 570000, itemizedDeductions: 18500 },
  c: { californiaAgi: 690000, federalAgi: 690000, itemizedDeductions: 28000, credits: 5200 },
};

const payment: CaDatedAmountFactValue = { date: "2025-06-20", amount: 10000 };

const waiver: CaEstimatedTaxWaiverFactValue = {
  amount: 150,
  explanation:
    "A wildfire evacuation order closed my home from June 2 to June 19, 2025, and my records burned, so my June 15 payment was late. I ask that $150 of the penalty be waived.",
};

/*
 * New York nonresident return (Form IT-203): wages for the July days she
 * worked at a client in Manhattan, taxed by New York. The credit's event is
 * in July, so Part III takes it from column (c).
 */
const newYork: OtherStateTaxFactValue = {
  state: "NY",
  items: [
    {
      description: "Wages, New York workdays",
      californiaAmount: 80000,
      otherStateAmount: 80000,
    },
  ],
  taxPaid: 5200,
  otherStateAdjustedGrossIncome: 80000,
};

const estimated = (key: string, value: unknown, note: string) =>
  fact("estimated_payments", key, value, note);

const estimatedTaxFacts: TaxFactRow[] = [
  estimated(PRIOR_YEAR_KEYS.caTax, 98000, `${VERBAL}: 2024 Form 540 lines 48, 61 and 62.`),
  estimated(PRIOR_YEAR_KEYS.caAgi, 940000, `${VERBAL}: 2024 Form 540 line 17.`),
  estimated(PRIOR_YEAR_KEYS.caWithholding, 79500, `${VERBAL}: 2024 Form 540 lines 71 and 73.`),
  estimated(PRIOR_YEAR_KEYS.federalAgi, 944000, `${VERBAL}: 2024 Form 1040 line 11.`),
  estimated(CA_PAYMENT_KEYS.estimatedTax, 10000, `${VERBAL}: one 2025 Form 540-ES payment.`),
  estimated(
    CA_PAYMENT_KEYS.priorYearOverpaymentApplied,
    1500,
    `${VERBAL}: 2024 overpayment applied to 2025.`,
  ),
  estimated(makeCaEstimatedTaxPaymentFactKey("june"), payment, `${VERBAL}: Web Pay receipt.`),
  estimated(
    CA_ESTIMATED_TAX_PENALTY_KEYS.unevenWithholding,
    unevenWithholding,
    `${VERBAL}: her pay stubs.`,
  ),
  estimated(CA_ESTIMATED_TAX_PENALTY_KEYS.waiver, waiver, `${VERBAL}: evacuation order.`),
  estimated(
    CA_ESTIMATED_TAX_PENALTY_KEYS.underpaymentPaidOn,
    "2026-04-03",
    `${VERBAL}: balance paid with the return.`,
  ),
  ...(["a", "b", "c"] as const).map((period) =>
    estimated(
      makeCaAnnualizedPeriodFactKey(period),
      periods[period],
      `${VERBAL}: pay stubs and receipts to the end of the period.`,
    ),
  ),
];

export const karldinFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "03/09/1979"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Santa Clara"),
  idFact("occupation", "Sales executive"),
  idFact("phone", "408-555-0158"),
  fact("wages", makeW2FactKey("halverd"), w2, "W-2 from Halverd Cloud Systems Inc."),
  fact(
    "mortgage",
    MORTGAGE_KEYS.interestForm1098,
    18000,
    "Form 1098 from Almaden Savings, box 1; no points in box 6.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.outstandingPrincipalForm1098,
    700000,
    "Form 1098 from Almaden Savings, box 2.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.originationDateForm1098,
    "03/14/2020",
    "Form 1098 from Almaden Savings, box 3.",
  ),
  fact("state_local_tax", "state_local_tax.real_estate", 12000, "Santa Clara County tax bill."),
  fact("state_local_tax", "state_local_tax.personal_property", 0, `${VERBAL}: none.`),
  fact("medical", "medical.expenses_total", 0, `${VERBAL}: none worth listing.`),
  fact("charitable", "charitable.cash", 30000, "Land trust and food bank statements."),
  fact("charitable", "charitable.noncash", 0, `${VERBAL}: none.`),
  fact("charitable", "charitable.carryover", 0, `${VERBAL}: none.`),
  fact(
    "state_local_tax",
    "state_local_tax.estimated_payments",
    10000,
    "Verbal: the June 20, 2025 Form 540-ES payment.",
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
  fact("other", CA_MISC_DEDUCTION_KEYS.investmentFees, 0, `${VERBAL}: no investment fees.`),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: employer plan.`),
  fact("other", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
  fact(
    "state_local_tax",
    makeOtherStateTaxFactKey("ny"),
    newYork,
    `${VERBAL}, from her 2025 New York Form IT-203: items, tax after credits, New York-source AGI.`,
  ),
  ...estimatedTaxFacts,
];
