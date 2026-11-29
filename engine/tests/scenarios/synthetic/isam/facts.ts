/*
 * A made-up taxpayer (README.md): every name and amount is invented. He has
 * no input documents: the business amounts and the look-back amounts are what
 * he states from his books, his film's depreciation schedule redone with
 * actual income, and his 2022 to 2024 returns.
 */

import {
  INCOME_FORECAST_LOOK_BACK_CATEGORY,
  INCOME_FORECAST_LOOK_BACK_FACT_KEY,
  makeBusinessFactKey,
  type BusinessFactValue,
  type IncomeForecastLookBackFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ISAM_USER_ID = "isam-integration";
export const ISAM_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ISAM_USER_ID,
  taxYear: ISAM_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const ISAM = {
  firstName: "Isam",
  lastName: "Varrowind",
  ssn: "400-00-8866",
  street: "2207 Pecan Hollow Drive",
  city: "Austin",
  state: "TX",
  zip: "78745",
};

const BUSINESS_ID = "varrowind-films";

/* His documentary film business (Schedule C, material participation), on the cash method. */
const films: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Documentary film production",
  code: "512100",
  name: "Varrowind Documentary Films",
  address: { street: "600 Congress Avenue", city: "Austin", state: "TX", zip: "78701" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 260000,
  expenses: { supplies: 70000, insurance: 8000, utilities: 7000 },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

/*
 * The look-back on a feature documentary he finished and released in 2022,
 * with a capitalized cost of $480,000, depreciated under the income forecast
 * method. 2025 is the 3rd tax year after 2022, a recomputation year. Redone
 * with the actual income, 2022 had $30,000 too much depreciation, 2023 $20,000
 * too little, and 2024 $12,000 too much; 2025 takes the net, $22,000 more.
 * Lines 1, 4 and 5 are his returns and his preparer's recomputed tax.
 */
export const isamLookBack: IncomeForecastLookBackFactValue = {
  recomputationYear: { incomeAdjustment: -22000, taxOnAdjustedIncome: 15926 },
  priorYears: [
    {
      taxYear: 2022,
      taxableIncome: 95000,
      incomeAdjustment: 30000,
      taxOnAdjustedIncome: 23836,
      taxAsReported: 16636,
    },
    {
      taxYear: 2023,
      taxableIncome: 120000,
      incomeAdjustment: -20000,
      taxOnAdjustedIncome: 17400,
      taxAsReported: 22200,
    },
    {
      taxYear: 2024,
      taxableIncome: 125000,
      incomeAdjustment: 12000,
      taxOnAdjustedIncome: 25923,
      taxAsReported: 23043,
    },
  ],
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ISAM_USER_ID, taxYear: ISAM_TAX_YEAR, suffix, value });

export const isamFacts: TaxFactRow[] = [
  idFact("name.first", ISAM.firstName),
  idFact("name.last", ISAM.lastName),
  idFact("ssn", ISAM.ssn),
  idFact("dob", "03/14/1981"),
  idFact("address.street", ISAM.street),
  idFact("address.city", ISAM.city),
  idFact("address.state", ISAM.state),
  idFact("address.zip", ISAM.zip),
  idFact("occupation", "Documentary filmmaker"),
  idFact("phone", "512-555-0186"),
  fact(
    "self_employment",
    makeBusinessFactKey(BUSINESS_ID),
    films,
    "Stated by Isam: his film business, from its 2025 books.",
  ),
  fact(
    INCOME_FORECAST_LOOK_BACK_CATEGORY,
    INCOME_FORECAST_LOOK_BACK_FACT_KEY,
    isamLookBack,
    "Stated by Isam: the film's depreciation schedule redone with actual income, and his 2022 to 2024 returns.",
  ),
];
