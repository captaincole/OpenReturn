/*
 * A made-up taxpayer (README.md): single, a full-year California resident in
 * Sacramento. A W-2, a licensed cannabis testing laboratory run as a sole
 * proprietor, two partnerships that run testing laboratories, and four
 * exclusions from income that FTB 4197 reports. Every name, number and
 * address is invented. The documents have no PDFs: their facts are the boxes
 * as they would print them.
 */

import {
  CA_CANNABIS_CODE,
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  makeBusinessFactKey,
  makeCaCannabisActivityFactKey,
  makeCaCannabisPassThroughFactKey,
  makeCaTaxExpenditureExclusionFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type CaCannabisActivityFactValue,
  type CaCannabisPassThroughFactValue,
  type CaTaxExpenditureExclusionFactValue,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const WEIRAMON_USER_ID = "weiramon-synthetic";
export const WEIRAMON_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";
const HOME = { line1: "418 Capitol Mall Ct", city: "Sacramento", state: "CA", zip: "95814" };
const TAXPAYER = { firstName: "Weiramon", lastName: "Taborwin", ssn: "400-00-4197" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: WEIRAMON_USER_ID,
  taxYear: WEIRAMON_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: WEIRAMON_USER_ID, taxYear: WEIRAMON_TAX_YEAR, suffix, value });

/* A part-time W-2 as a quality manager at a state agency. */
const agencyW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Delta Water Quality Board",
  employerEin: "12-3454197",
  employerAddress: { line1: "1001 I St", city: "Sacramento", state: "CA", zip: "95814" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 64000,
  box2: 6100,
  box3: 64000,
  box4: 3968,
  box5: 64000,
  box6: 928,
  box14: [{ label: "CA SDI", amount: 768 }],
  box15: "CA",
  box16: 64000,
  box17: 2300,
};

export const LAB_ID = "taborwin-analytical";
export const LAB_KEY = makeBusinessFactKey(LAB_ID);

/*
 * The laboratory tests cannabis for licensed sellers under a CA MAUCRSA
 * testing license. It sells no goods. Line 28 is $78,000.
 */
const lab: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Cannabis testing laboratory",
  code: "541380",
  name: "Taborwin Analytical Lab",
  address: { street: "77 Richards Blvd", city: "Sacramento", state: "CA", zip: "95811" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 186000,
  expenses: {
    insurance: 4800,
    legalAndProfessional: 3500,
    rentOtherProperty: 30000,
    supplies: 24500,
    taxesAndLicenses: 9000,
    utilities: 6200,
  },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

const labActivity: CaCannabisActivityFactValue = { businessKey: LAB_KEY, creditsGenerated: 0 };

/*
 * A limited partner who works in both laboratories more than 500 hours, so
 * each is nonpassive: ordinary business income only.
 */
const partnerK1 = (
  name: string,
  ein: string,
  income: number,
  percent: number,
): PartnershipK1FactValue => ({
  form: "1065",
  entityName: name,
  entityEin: ein,
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "limited",
  profitPercent: percent,
  lossPercent: percent,
  capitalPercent: percent,
  boxes: [
    { box: "1", amount: income },
    { box: "20", code: "Z" },
  ],
  section199A: {
    businessName: name,
    qualifiedBusinessIncome: income,
    w2Wages: 0,
    qualifiedPropertyUbia: 0,
    specifiedService: false,
  },
});

export const ASSAY_ID = "delta-assay-partners";
export const FOOTHILL_ID = "foothill-compliance-labs";
const assayK1 = partnerK1("Delta Assay Partners", "00-0004197", 14000, 20);
const foothillK1 = partnerK1("Foothill Compliance Labs LP", "00-0014197", 9000, 10);

const holding = (basis: number): K1HoldingFactValue => ({
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: basis,
  // The California Schedule K-1 shows no adjustment on the Schedule E items (Schedule CA line 5).
  californiaScheduleEAdjustment: 0,
});

/* The schedule each partnership attaches to the K-1 (565) for FTB 4197. */
const assayShare: CaCannabisPassThroughFactValue = {
  entityName: assayK1.entityName,
  k1Key: makePartnershipK1FactKey(ASSAY_ID),
  deductionsFromPte: 41000,
  creditsFromPte: 0,
};
const foothillShare: CaCannabisPassThroughFactValue = {
  entityName: foothillK1.entityName,
  k1Key: makePartnershipK1FactKey(FOOTHILL_ID),
  deductionsFromPte: 23500,
  creditsFromPte: 0,
};

const exclusion = (
  code: CaTaxExpenditureExclusionFactValue["code"],
  amount: number,
): CaTaxExpenditureExclusionFactValue => ({ code, amount });

const SETTLEMENT = `${VERBAL}: the settlement letters; no amount was in federal income.`;

export const weiramonFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "04/09/1984"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Sacramento"),
  idFact("occupation", "Laboratory director"),
  idFact("phone", "916-555-0197"),
  fact("wages", makeW2FactKey("delta-water"), agencyW2, "W-2 from Delta Water Quality Board."),
  fact(
    "health_coverage",
    "health_coverage.full_year_mec",
    true,
    `${VERBAL}: employer plan all year.`,
  ),
  fact("use_tax", "use_tax.owed_amount", 0, `${VERBAL}: no out-of-state purchases.`),
  fact(
    "self_employment",
    CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee,
    false,
    `${VERBAL}: an independent business for California too.`,
  ),
  fact("self_employment", LAB_KEY, lab, `${VERBAL}: the laboratory's books.`),
  fact(
    "other",
    makeCaCannabisActivityFactKey(LAB_ID),
    labActivity,
    `${VERBAL}: the lab holds a CA MAUCRSA testing license (${CA_CANNABIS_CODE}); no California credits.`,
  ),
  fact("k1", makePartnershipK1FactKey(ASSAY_ID), assayK1, "Schedule K-1 (Form 1065)."),
  fact("k1", makeK1HoldingFactKey(ASSAY_ID), holding(30000), VERBAL),
  fact("k1", makePartnershipK1FactKey(FOOTHILL_ID), foothillK1, "Schedule K-1 (Form 1065)."),
  fact("k1", makeK1HoldingFactKey(FOOTHILL_ID), holding(18000), VERBAL),
  fact(
    "other",
    makeCaCannabisPassThroughFactKey(ASSAY_ID),
    assayShare,
    "Schedule attached to the Schedule K-1 (565), Delta Assay Partners.",
  ),
  fact(
    "other",
    makeCaCannabisPassThroughFactKey(FOOTHILL_ID),
    foothillShare,
    "Schedule attached to the Schedule K-1 (565), Foothill Compliance Labs LP.",
  ),
  fact(
    "other",
    makeCaTaxExpenditureExclusionFactKey("woolsey-settlement"),
    exclusion("TWWE", 12000),
    SETTLEMENT,
  ),
  fact(
    "other",
    makeCaTaxExpenditureExclusionFactKey("emergency-grant"),
    exclusion("EFAG", 1500),
    `${VERBAL}: the college's grant letter; not in federal income.`,
  ),
  fact(
    "other",
    makeCaTaxExpenditureExclusionFactKey("student-loan-discharge"),
    exclusion("ARPSLF", 18400),
    `${VERBAL}: the servicer's discharge letter; no Form 1099-C came.`,
  ),
  fact(
    "other",
    makeCaTaxExpenditureExclusionFactKey("zogg-settlement"),
    exclusion("ZWE", 6000),
    SETTLEMENT,
  ),
];
