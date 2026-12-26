/*
 * Made-up taxpayers (README.md): Annoura Selwyn and Alliandre Tremaine are
 * registered domestic partners in San Luis Obispo, California. Each files a
 * federal return as single; together they file one California return as
 * married/RDP filing jointly. This filing is Annoura's: the engine computes her
 * federal return, and Alliandre's own federal return is stated line by line.
 * Every name, number and address is invented. No fact has a document.
 */

import {
  CA_FILING_STATUS_KEY,
  RDP_PARTNER_CALIFORNIA_KEY,
  RDP_PARTNER_RETURN_KEY,
  SPOUSE_KEYS,
  STUDENT_LOAN_KEYS,
  caScheduleCaAdditionKey,
  makeDividendFactKey,
  makeGovernmentPaymentsFactKey,
  makeInterestFactKey,
  makeStudentLoanInterestFactKey,
  makeTradeFactKey,
  makeTraditionalIraFactKey,
  makeW2FactKey,
  rdpAdjustmentKey,
  type DividendFactValue,
  type GovernmentPaymentsFactValue,
  type InterestFactValue,
  type RdpPartnerCaliforniaValue,
  type RdpPartnerReturnValue,
  type StudentLoanInterestFactValue,
  type TradeFactValue,
  type TraditionalIraFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ANNOURA_USER_ID = "annoura-synthetic";
export const ANNOURA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";
const HOME = { line1: "418 Laurel Bluff Rd", city: "San Luis Obispo", state: "CA", zip: "93401" };
const TAXPAYER = { firstName: "Annoura", lastName: "Selwyn", ssn: "400-00-0731" };
const PARTNER = { firstName: "Alliandre", lastName: "Tremaine", ssn: "400-00-0732" };
const BROKER = "coastline-brokerage";
const VERBAL = "Verbal, 2026-11-29";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ANNOURA_USER_ID,
  taxYear: ANNOURA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ANNOURA_USER_ID, taxYear: ANNOURA_TAX_YEAR, suffix, value });

/*
 * Annoura's W-2. Box 1 includes $4,800 of imputed income: her employer's
 * health plan covers Alliandre, which federal law taxes and California does
 * not. No retirement plan (box 13).
 */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Central Coast Water Authority",
  employerEin: "12-3456791",
  employerAddress: {
    line1: "250 Reservoir Way",
    city: "San Luis Obispo",
    state: "CA",
    zip: "93405",
  },
  employee: { ...TAXPAYER, address: HOME },
  box1: 95000,
  box2: 11200,
  box3: 95000,
  box4: 5890,
  box5: 95000,
  box6: 1378,
  box14: [{ label: "CA SDI", amount: 1140 }],
  box15: "CA",
  box16: 90200,
  box17: 4300,
};

const interest: InterestFactValue = {
  payerName: "Morro Bay Credit Union",
  box1: 1200,
  box8: 500,
};

const dividends: DividendFactValue = {
  payerName: "Coastline Brokerage",
  box1a: 2400,
  box1b: 1800,
};

/* A short-term loss of $4,500: line 7a takes the $3,000 limit. */
export const ANNOURA_SALES: TradeFactValue[] = [
  {
    tradeId: "cb-a-01",
    description: "ZETA ROBOTICS INC",
    quantity: 100,
    dateAcquired: "02/10/25",
    dateSold: "09/22/25",
    proceeds: 5500,
    costBasis: 10000,
  },
];

export const ANNOURA_BOXES: Record<string, string> = { "cb-a-01": "partI.boxA" };

const unemployment: GovernmentPaymentsFactValue = {
  payerName: "California Employment Development Department",
  box1: 2000,
};

const studentLoan: StudentLoanInterestFactValue = {
  lenderName: "Golden Bear Student Loans",
  box1: 2000,
};

/* A traditional IRA contribution; Annoura has no workplace plan. */
const traditionalIra: TraditionalIraFactValue = { contributions: 7000 };

/*
 * Alliandre's own 2025 federal return (single), as Alliandre states it:
 * part-time wages, interest, dividends, an IRA distribution, a capital gain,
 * a pottery studio (Schedule C), a rental house at a loss, a raffle prize and
 * social security. Line 6b is the Form 1040 worksheet as a single filer;
 * line 15 is half of the studio's self-employment tax.
 */
export const ALLIANDRE_RETURN: RdpPartnerReturnValue = {
  adjustedGrossIncome: 66076,
  dependentsClaimed: 0,
  // No student loans: the couple's line 21 is Annoura's interest alone.
  studentLoanInterestPaid: 0,
  // Nothing excluded on Forms 8815, 8839 or 4563: the couple's line 6b adds nothing back.
  exclusions: { savingsBondInterest: 0, adoptionBenefits: 0, americanSamoa: 0 },
  // No one claims Alliandre as a dependent: the couple's line 21 is figured.
  claimedAsDependent: false,
  lines: {
    "1a": 38000,
    "2a": 300,
    "2b": 800,
    "3a": 600,
    "3b": 1000,
    "4a": 6000,
    "4b": 6000,
    "6a": 30000,
    "6b": 24200,
    "7a": 2000,
    b3: 6000,
    b5: -12000,
    b8i: 500,
    c15: 424,
  },
};

/*
 * Alliandre's California amounts for the joint return, as Alliandre states
 * them: W-2 box 16 equals box 1 and box 17 holds the California tax withheld;
 * two California estimated payments for the studio. No California
 * difference on Alliandre's own lines: the social security that California
 * excludes is figured for the couple from column A. Alliandre has nothing
 * that Schedule A lists (a renter's partner, no gifts).
 */
export const ALLIANDRE_CALIFORNIA: RdpPartnerCaliforniaValue = {
  stateWages: 38000,
  californiaWithholding: 1150,
  estimatedAndOtherPayments: 600,
  scheduleCa: { subtractions: {}, additions: {} },
  itemizedDeductions: "none",
};

export const annouraFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "04/17/1984"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "San Luis Obispo"),
  idFact("occupation", "Hydrologist"),
  idFact("phone", "805-555-0173"),
  fact(
    "identity",
    SPOUSE_KEYS.firstName,
    PARTNER.firstName,
    `${VERBAL}: registered domestic partner's name.`,
  ),
  fact(
    "identity",
    SPOUSE_KEYS.lastName,
    PARTNER.lastName,
    `${VERBAL}: registered domestic partner's name.`,
  ),
  fact("identity", SPOUSE_KEYS.ssn, PARTNER.ssn, `${VERBAL}: registered domestic partner's SSN.`),
  fact(
    "identity",
    SPOUSE_KEYS.dob,
    "08/03/1958",
    `${VERBAL}: registered domestic partner's date of birth.`,
  ),
  fact(
    "identity",
    SPOUSE_KEYS.occupation,
    "Ceramicist",
    `${VERBAL}: registered domestic partner's occupation.`,
  ),
  fact(
    "wages",
    makeW2FactKey("central-coast-water"),
    w2,
    "W-2 from Central Coast Water Authority.",
  ),
  fact(
    "investment_income",
    makeInterestFactKey("morro-bay-cu"),
    interest,
    "1099-INT, Morro Bay CU.",
  ),
  fact(
    "investment_income",
    makeDividendFactKey(BROKER),
    dividends,
    "Coastline Brokerage 1099-DIV.",
  ),
  ...ANNOURA_SALES.map((trade) =>
    fact(
      "investment_income",
      makeTradeFactKey(BROKER, trade.tradeId),
      trade,
      "Coastline Brokerage 1099-B.",
    ),
  ),
  fact(
    "other",
    makeGovernmentPaymentsFactKey("ca-edd", "unemployment-2025"),
    unemployment,
    "1099-G, California EDD.",
  ),
  fact(
    "education",
    makeStudentLoanInterestFactKey("golden-bear"),
    studentLoan,
    "1098-E, Golden Bear Student Loans.",
  ),
  fact(
    "education",
    STUDENT_LOAN_KEYS.claimedAsDependent,
    false,
    `${VERBAL}: no one claims Annoura as a dependent.`,
  ),
  fact(
    "retirement",
    makeTraditionalIraFactKey("taxpayer"),
    traditionalIra,
    `${VERBAL}: IRA statement.`,
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, `${VERBAL}: covered all year.`),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
  fact(
    "state_local_tax",
    caScheduleCaAdditionKey("2b"),
    { amount: 0, taxExemptInterest: 500 },
    `${VERBAL}: the box 8 interest is from California school bonds.`,
  ),
  fact(
    "filing_status",
    CA_FILING_STATUS_KEY,
    "married_filing_jointly",
    `${VERBAL}: registered domestic partners on December 31, 2025, filing jointly for California.`,
  ),
  fact(
    "other",
    RDP_PARTNER_RETURN_KEY,
    ALLIANDRE_RETURN,
    `${VERBAL}: Alliandre's 2025 Form 1040 and Schedule 1, prepared elsewhere.`,
  ),
  fact(
    "other",
    RDP_PARTNER_CALIFORNIA_KEY,
    ALLIANDRE_CALIFORNIA,
    `${VERBAL}: Alliandre's 2025 W-2 state boxes and California estimated payments.`,
  ),
  // Pub. 737 line 1h: the partner's coverage in W-2 box 1, excluded for California.
  fact(
    "other",
    rdpAdjustmentKey("1h"),
    -4800,
    `${VERBAL}: imputed income for Alliandre's coverage.`,
  ),
  // Pub. 737 line 5: the recalculated joint Form 8582 allows none of the $12,000 rental loss.
  fact(
    "other",
    rdpAdjustmentKey("b5"),
    12000,
    `${VERBAL}: joint Form 8582, modified AGI over $150,000.`,
  ),
  // Pub. 737 line 20: Annoura is not covered by a plan; the joint worksheet allows the whole $7,000.
  fact(
    "other",
    rdpAdjustmentKey("c20"),
    0,
    `${VERBAL}: joint IRA worksheet, modified AGI under $236,000.`,
  ),
];
