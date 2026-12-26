/*
 * Made-up taxpayers (README.md): Reanne Corly and Kirstian Dalewyn are
 * registered domestic partners in Davis, California. Each files a federal
 * return as single and takes the standard deduction; together they file one
 * California return as married/RDP filing jointly and itemize there. This
 * filing is Reanne's: the engine computes her federal return. Kirstian's
 * federal return and California amounts are stated. Every name, number and
 * address is invented. No fact has a document.
 */

import {
  CA_FILING_STATUS_KEY,
  COMMUNITY_PROPERTY_KEYS,
  MORTGAGE_KEYS,
  RDP_PARTNER_CALIFORNIA_KEY,
  RDP_PARTNER_RETURN_KEY,
  SPOUSE_KEYS,
  makeInterestFactKey,
  makeW2FactKey,
  rdpAdjustmentKey,
  type InterestFactValue,
  type RdpPartnerCaliforniaValue,
  type RdpPartnerReturnValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const REANNE_USER_ID = "reanne-synthetic";
export const REANNE_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-02T00:00:00Z";
const HOME = { line1: "2207 Oak Savanna Ln", city: "Davis", state: "CA", zip: "95616" };
const TAXPAYER = { firstName: "Reanne", lastName: "Corly", ssn: "400-00-0841" };
const PARTNER = { firstName: "Kirstian", lastName: "Dalewyn", ssn: "400-00-0842" };
const VERBAL = "Verbal, 2026-12-02";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: REANNE_USER_ID,
  taxYear: REANNE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: REANNE_USER_ID, taxYear: REANNE_TAX_YEAR, suffix, value });

/* Reanne's W-2: box 16 equals box 1; California SDI at 1.2% in box 14. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Yolo Valley Seed Cooperative",
  employerEin: "12-3456841",
  employerAddress: { line1: "41 Levee Rd", city: "Woodland", state: "CA", zip: "95695" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 118000,
  box2: 15100,
  box3: 118000,
  box4: 7316,
  box5: 118000,
  box6: 1711,
  box14: [{ label: "CA SDI", amount: 1416 }],
  box15: "CA",
  box16: 118000,
  box17: 4200,
};

const interest: InterestFactValue = { payerName: "Putah Creek Credit Union", box1: 600 };

/*
 * Kirstian's own 2025 federal return (single), as Kirstian states it: wages
 * (box 1 leaves out the employer's $3,000 HSA contribution), $2,400 of
 * taxable interest ($800 of it from Treasury notes) and $1,500 of
 * tax-exempt interest from Oregon municipal bonds. Standard deduction.
 */
export const KIRSTIAN_RETURN: RdpPartnerReturnValue = {
  adjustedGrossIncome: 74400,
  dependentsClaimed: 0,
  studentLoanInterestPaid: 0,
  lines: { "1a": 72000, "2a": 1500, "2b": 2400 },
};

/*
 * Kirstian's California amounts. W-2 box 16 holds $75,000: California taxes
 * the employer's HSA contribution. Column B line 2: the Treasury interest
 * California does not tax. Column C line 1a: the HSA contribution; line 2:
 * the Oregon bond interest California taxes. Kirstian's Schedule A,
 * completed for the couple: California income tax and SDI ($1,900 + $864),
 * the property tax and mortgage interest of a Truckee cabin (a second home
 * with its own loan of $160,000), and $2,000 of gifts. With Reanne's loan
 * of $150,000 the couple's debt is under $750,000.
 */
export const KIRSTIAN_CALIFORNIA: RdpPartnerCaliforniaValue = {
  stateWages: 75000,
  californiaWithholding: 1900,
  estimatedAndOtherPayments: 1000,
  scheduleCa: { subtractions: { "2b": 800 }, additions: { "1a": 3000, "2b": 1500 } },
  itemizedDeductions: {
    scheduleA: { "5a": 2764, "5b": 2400, "8a": 6000, "11": 2000 },
    combinedHomeDebtWithinLimit: true,
  },
};

export const reanneFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "06/21/1988"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Yolo"),
  idFact("occupation", "Agronomist"),
  idFact("phone", "530-555-0184"),
  fact("identity", SPOUSE_KEYS.firstName, PARTNER.firstName, `${VERBAL}: partner's name.`),
  fact("identity", SPOUSE_KEYS.lastName, PARTNER.lastName, `${VERBAL}: partner's name.`),
  fact("identity", SPOUSE_KEYS.ssn, PARTNER.ssn, `${VERBAL}: partner's SSN.`),
  fact("identity", SPOUSE_KEYS.dob, "02/11/1985", `${VERBAL}: partner's date of birth.`),
  fact("identity", SPOUSE_KEYS.occupation, "Civil engineer", `${VERBAL}: partner's occupation.`),
  fact("wages", makeW2FactKey("yolo-valley-seed"), w2, "W-2 from Yolo Valley Seed Cooperative."),
  fact(
    "investment_income",
    makeInterestFactKey("putah-creek-cu"),
    interest,
    "1099-INT, Putah Creek CU.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.interestForm1098,
    6000,
    "Form 1098 from Sierra Pines Bank, box 1.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.outstandingPrincipalForm1098,
    150000,
    "Form 1098 from Sierra Pines Bank, box 2.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.originationDateForm1098,
    "05/14/2019",
    "Form 1098 from Sierra Pines Bank, box 3.",
  ),
  fact("state_local_tax", "state_local_tax.real_estate", 2400, "Yolo County tax bill, 2025."),
  fact("charitable", "charitable.cash", 800, "Davis Food Co-op Foundation receipt."),
  fact("charitable", "charitable.noncash", 0, `${VERBAL}: no gifts of property.`),
  fact("charitable", "charitable.carryover", 0, `${VERBAL}: no carryover from 2024.`),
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
  fact("medical", "medical.expenses_total", 0, `${VERBAL}: small medical bills only.`),
  fact("state_local_tax", "state_local_tax.personal_property", 0, `${VERBAL}: none.`),
  fact("misc_deductions", "misc_deductions.investment_fees", 0, `${VERBAL}: no investment fees.`),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: covered all year.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
  fact(
    "filing_status",
    CA_FILING_STATUS_KEY,
    "married_filing_jointly",
    `${VERBAL}: registered domestic partners on December 31, 2025, filing jointly for California.`,
  ),
  fact(
    "other",
    COMMUNITY_PROPERTY_KEYS.splitsIncome,
    false,
    `${VERBAL}: a written agreement keeps each partner's earnings separate.`,
  ),
  fact(
    "other",
    RDP_PARTNER_RETURN_KEY,
    KIRSTIAN_RETURN,
    `${VERBAL}: Kirstian's 2025 Form 1040, prepared elsewhere.`,
  ),
  fact(
    "other",
    RDP_PARTNER_CALIFORNIA_KEY,
    KIRSTIAN_CALIFORNIA,
    `${VERBAL}: Kirstian's W-2 state boxes, California payments, Schedule CA items and Schedule A.`,
  ),
  // Pub. 737 line 1h: neither employer's plan covers the other partner.
  fact("other", rdpAdjustmentKey("1h"), 0, `${VERBAL}: no imputed coverage income.`),
  // Pub. 737 line 20: neither partner contributed to a traditional IRA.
  fact("other", rdpAdjustmentKey("c20"), 0, `${VERBAL}: no IRA contributions.`),
];
