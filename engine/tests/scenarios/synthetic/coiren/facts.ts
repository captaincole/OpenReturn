/*
 * A made-up taxpayer (README.md): every name and amount is invented. The
 * Schedule K-1 (Form 1120-S) is a made PDF in docs/ (generate-docs.ts); the
 * W-2 has none: its facts are the boxes as it would print them. The rest are
 * Coiren's answers.
 */

import {
  makeK1HoldingFactKey,
  makeSCorporationK1FactKey,
  makeStockBasisFactKey,
  makeW2FactKey,
  type K1HoldingFactValue,
  type SCorporationK1FactValue,
  type StockBasisAnswers,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const COIREN_USER_ID = "coiren-integration";
export const COIREN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: COIREN_USER_ID,
  taxYear: COIREN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const COIREN = {
  taxpayer: { firstName: "Coiren", lastName: "Dalmere", ssn: "400-00-7203" },
  street: "418 Shadar Lane",
  city: "Austin",
  state: "TX",
  zip: "78704",
};

const address = { line1: COIREN.street, city: COIREN.city, state: COIREN.state, zip: COIREN.zip };

const BINDERY_EIN = "00-0072031";
export const BINDERY_ID = "shadar-bindery";

/* Coiren's W-2 from the S corporation she owns and runs. */
const binderyW2: W2FactValue = {
  employerName: "Shadar Bindery, Inc.",
  employerEin: BINDERY_EIN,
  employerAddress: address,
  employee: { ...COIREN.taxpayer, address },
  box1: 90000,
  box2: 11000,
  box3: 90000,
  box4: 5580,
  box5: 90000,
  box6: 1305,
};

/*
 * The K-1 for 2025: a large ordinary loss, interest, dividends, a net
 * long-term capital loss, a cash gift to a 60% charity, tax-exempt interest,
 * nondeductible expenses, a cash distribution and $6,000 repaid on one of
 * Coiren's loans to the company. The section 199A statement gives the loss
 * as QBI.
 */
export const binderyK1: SCorporationK1FactValue = {
  form: "1120-S",
  entityName: "Shadar Bindery, Inc.",
  entityEin: BINDERY_EIN,
  finalK1: false,
  amendedK1: false,
  allocationPercent: 100,
  sharesAtStart: 1000,
  sharesAtEnd: 1000,
  boxes: [
    { box: "1", amount: -48000 },
    { box: "4", amount: 600 },
    { box: "5a", amount: 400 },
    { box: "5b", amount: 300 },
    { box: "8a", amount: -2000 },
    { box: "12", code: "A", amount: 1500 },
    { box: "16", code: "A", amount: 200 },
    { box: "16", code: "C", amount: 700 },
    { box: "16", code: "D", amount: 5000 },
    { box: "16", code: "E", amount: 6000 },
    { box: "17", code: "V" },
  ],
  section199A: {
    businessName: "Shadar Bindery, Inc.",
    qualifiedBusinessIncome: -48000,
    w2Wages: 90000,
    qualifiedPropertyUbia: 0,
    specifiedService: false,
  },
};

/*
 * Coiren's answers: she runs the bindery full time and all of her money in it
 * is at risk. Her stock basis at the start of 2025 was $30,000 (her 2024 Form
 * 7203 line 15); she put $5,000 more in. She got the stock when her LLC
 * became the corporation. Her 2024 form carried a $4,000 ordinary loss, all
 * of it qualified (QBI). The corporation's statement lists $250 of other basis
 * increases and $400 of other decreases. She has three loans to the company:
 * two notes and an open account; the company repaid $6,000 of the first note.
 */
const binderyHolding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  stockBasisAtStart: 30000,
  capitalContributions: 5000,
  stockAcquiredAs: "other",
  carriedLosses: { basis: { ordinaryBusinessLoss: 4000 } },
  carriedQualifiedBusinessLoss: 4000,
};

/* Her Form 7203 answers that the holding does not hold: item D(5), item E, lines 3m and 13, the loans. */
const binderyStockBasis: StockBasisAnswers = {
  stockAcquiredDescription: "LLC interest converted to stock",
  section1367Election: false,
  adjustments: { otherIncreases: 250, otherDecreases: 400 },
  loans: [
    { kind: "formal_note", balanceAtStart: 20000, debtBasisAtStart: 20000, principalRepaid: 6000 },
    { kind: "formal_note", balanceAtStart: 10000, debtBasisAtStart: 4000 },
    { kind: "open_account", balanceAtStart: 3000, newLoans: 2000, debtBasisAtStart: 3000 },
  ],
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: COIREN_USER_ID, taxYear: COIREN_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-29";

export const coirenFacts: TaxFactRow[] = [
  idFact("name.first", COIREN.taxpayer.firstName),
  idFact("name.last", COIREN.taxpayer.lastName),
  idFact("ssn", COIREN.taxpayer.ssn),
  idFact("dob", "09/03/1980"),
  idFact("address.street", COIREN.street),
  idFact("address.city", COIREN.city),
  idFact("address.state", COIREN.state),
  idFact("address.zip", COIREN.zip),
  idFact("occupation", "Bookbinder"),
  idFact("phone", "512-555-0172"),
  fact("wages", makeW2FactKey(BINDERY_ID), binderyW2, "W-2 from Shadar Bindery, Inc."),
  fact(
    "k1",
    makeSCorporationK1FactKey(BINDERY_ID),
    binderyK1,
    "Schedule K-1 (Form 1120-S) from Shadar Bindery, Inc. (docs/01-schedule-k1-shadar-bindery.pdf).",
  ),
  fact(
    "k1",
    makeK1HoldingFactKey(BINDERY_ID),
    binderyHolding,
    `${VERBAL}: Coiren's basis and carried loss from her 2024 Form 7203.`,
  ),
  fact(
    "k1",
    makeStockBasisFactKey(makeSCorporationK1FactKey(BINDERY_ID)),
    binderyStockBasis,
    `${VERBAL}: the loans from the company's ledger; the other adjustments from its statement.`,
  ),
];
