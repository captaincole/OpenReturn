/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the facts are the boxes as the W-2 and the 1099-INT would print
 * them, the broker's foreign income statement, and the taxpayer's answers
 * from her 2024 Schedules B (Form 1116).
 */

import {
  FOREIGN_TAX_CARRYOVER_KEYS,
  FOREIGN_TAX_CREDIT_KEYS,
  PRIOR_YEAR_KEYS,
  makeForeignIncomeStatementKey,
  makeInterestFactKey,
  makeStatedForeignTaxKey,
  makeW2FactKey,
  type ForeignIncomeStatementValue,
  type ForeignTaxCarryoverByYearValue,
  type InterestFactValue,
  type StatedForeignTaxValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ILYENA_USER_ID = "ilyena-synthetic";
export const ILYENA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

export const ILYENA = {
  firstName: "Ilyena",
  lastName: "Corvane",
  ssn: "400-00-1162",
  street: "5120 Paramount Lane",
  city: "Austin",
  state: "TX",
  zip: "78745",
};

const address = { line1: ILYENA.street, city: ILYENA.city, state: ILYENA.state, zip: ILYENA.zip };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ILYENA_USER_ID,
  taxYear: ILYENA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

/* W-2: box 1 holds the wages of the Stuttgart assignment too (the stated German tax below). */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Lonestar Alloy Research, Inc.",
  employerEin: "00-0001162",
  employerAddress: { line1: "800 Congress Ave", city: "Austin", state: "TX", zip: "78701" },
  employee: { firstName: ILYENA.firstName, lastName: ILYENA.lastName, ssn: ILYENA.ssn, address },
  box1: 160000,
  box2: 25000,
  box3: 160000,
  box4: 9920,
  box5: 160000,
  box6: 2320,
};

/* A brokerage account holding Canadian government bonds: passive category interest. */
const BROKER_SLUG = "bluebonnet-brokerage";
const brokerInterest: InterestFactValue = {
  payerName: "Bluebonnet Brokerage LLC",
  payerTin: "00-0011162",
  box1: 9500,
  box6: 380,
  box7: "Canada",
};

const brokerForeignIncome: ForeignIncomeStatementValue = { grossIncome: 9500 };

/* German income tax on the wages of a four-month Stuttgart assignment (general category). */
const germanTax: StatedForeignTaxValue = {
  payer: "Lonestar Alloy Research, Inc. (Stuttgart assignment)",
  country: "Germany",
  category: "general",
  incomeKind: "other",
  description: "Wages",
  grossIncome: 40000,
  foreignTaxPaid: 12000,
  foreignTaxInForeignCurrency: 11040,
  datePaid: "Various",
};

/*
 * Passive: the 2024 Schedule B line 8, then what changed since: the 2024
 * estimated carryback to 2023 was $100 and the actual $60 (line 2a), Canada
 * refunded $70 of the 2019 tax (line 2b), and an IRS audit of 2021 raised that
 * year's unused tax by $30 (line 2c).
 */
const passiveCarryover: ForeignTaxCarryoverByYearValue = {
  carryover: { "2016": 350, "2019": 420, "2021": 600, "2024": 250 },
  carrybackFrom2024: { estimated: 100, actual: 60 },
  redeterminations: { "2019": -70 },
  otherAdjustments: [{ description: "2021 audit", amounts: { "2021": 30 } }],
};

/* General: the 2024 Schedule B line 8 for the wages taxed abroad in earlier years. */
const generalCarryover: ForeignTaxCarryoverByYearValue = {
  carryover: { "2015": 700, "2018": 1200, "2023": 900 },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ILYENA_USER_ID, taxYear: ILYENA_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-28";
const interestKey = makeInterestFactKey(BROKER_SLUG);

export const ilyenaFacts: TaxFactRow[] = [
  idFact("name.first", ILYENA.firstName),
  idFact("name.last", ILYENA.lastName),
  idFact("ssn", ILYENA.ssn),
  idFact("dob", "11/02/1979"),
  idFact("address.street", ILYENA.street),
  idFact("address.city", ILYENA.city),
  idFact("address.state", ILYENA.state),
  idFact("address.zip", ILYENA.zip),
  idFact("occupation", "Materials scientist"),
  idFact("phone", "512-555-0162"),
  fact("wages", makeW2FactKey("lonestar-alloy"), w2, "W-2 from Lonestar Alloy Research."),
  fact("investment_income", interestKey, brokerInterest, "Form 1099-INT from Bluebonnet."),
  fact(
    "investment_income",
    makeForeignIncomeStatementKey(interestKey),
    brokerForeignIncome,
    `${VERBAL}: the interest is all from the Canadian bonds.`,
  ),
  fact(
    "foreign",
    makeStatedForeignTaxKey("stuttgart-assignment-2025"),
    germanTax,
    `${VERBAL}: German tax assessment for the Stuttgart assignment; EUR 11,040 at the payment dates' rates.`,
  ),
  fact(
    "foreign",
    FOREIGN_TAX_CARRYOVER_KEYS.byYear.passive,
    passiveCarryover,
    "2024 Schedule B (Form 1116), passive, line 8; Canada Revenue Agency refund notice; IRS audit letter for 2021.",
  ),
  fact(
    "foreign",
    FOREIGN_TAX_CARRYOVER_KEYS.byYear.general,
    generalCarryover,
    "2024 Schedule B (Form 1116), general, line 8.",
  ),
  fact("foreign", FOREIGN_TAX_CARRYOVER_KEYS.carryback.passive, 0, `${VERBAL}: none.`),
  fact(
    "foreign",
    FOREIGN_TAX_CARRYOVER_KEYS.carryback.general,
    0,
    `${VERBAL}: none; the older carryovers used up 2024's general excess limitation.`,
  ),
  fact("other", PRIOR_YEAR_KEYS.foreignLossAccounts, false, `${VERBAL}: none.`),
  fact(
    "foreign",
    FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable,
    false,
    `${VERBAL}: all of the foreign tax is creditable (the common case).`,
  ),
  /* Form 6251 line 8 (README.md): no AMT foreign tax credit carryover from earlier years. */
  fact("other", PRIOR_YEAR_KEYS.amtForeignTaxCarryoverPassive, 0, `${VERBAL}: none.`),
  fact("other", PRIOR_YEAR_KEYS.amtForeignTaxCarryoverGeneral, 0, `${VERBAL}: none.`),
];
