/*
 * A made-up single refiner (README.md): every name and amount is invented. The
 * Schedule K-1 (Form 1065) is a made PDF in docs/ (generate-docs.ts). The
 * refinery's low sulfur diesel amounts come from its own records: no
 * information return reports them, so they are stated answers.
 */

import {
  makeBusinessFactKey,
  makeEstimatedTaxPaymentFactKey,
  makeK1HoldingFactKey,
  makeLowSulfurDieselFactKey,
  makePartnershipK1FactKey,
  type BusinessFactValue,
  type DatedAmountFactValue,
  type K1HoldingFactValue,
  type LowSulfurDieselFactValue,
  type PartnershipK1FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ALUDRA_USER_ID = "aludra-synthetic";
export const ALUDRA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-27T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ALUDRA_USER_ID,
  taxYear: ALUDRA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const ALUDRA = {
  taxpayer: { firstName: "Aludra", lastName: "Senvarre", ssn: "400-00-8896" },
  street: "1907 Mesquite Ridge Road",
  city: "Odessa",
  state: "TX",
  zip: "79762",
};

export const REFINERY_ID = "senvarre-tolling-refinery";
export const REFINERY_KEY = makeBusinessFactKey(REFINERY_ID);

/*
 * The refinery processes crude oil for others under tolling contracts: it is
 * paid a fee per barrel and holds no inventory. Supplies hold the catalyst and
 * chemicals before the credit lowers them.
 */
export const refinery: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Petroleum refining under tolling contracts",
  code: "324110",
  name: "Senvarre Tolling Refinery",
  address: { street: "4400 Refinery Spur Road", city: "Odessa", state: "TX", zip: "79766" },
  accountingMethod: "accrual",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: true,
  filedRequired1099: true,
  sellsGoods: false,
  grossReceipts: 3600000,
  expenses: {
    insurance: 95000,
    repairs: 210000,
    supplies: 620000,
    taxesAndLicenses: 140000,
    utilities: 480000,
    wages: 1400000,
  },
  specifiedService: false,
  w2WagesPaid: 1400000,
  qualifiedPropertyUbia: 0,
};

export const FACILITY_ID = "odessa-hydrotreater";
export const FACILITY_KEY = makeLowSulfurDieselFactKey(FACILITY_ID);

/*
 * The refinery's one facility. Its 2002 runs are the instructions' example
 * (165,000 barrels: 20%), its 2003 to 2009 qualified costs were $40,000,000,
 * and the credits of earlier years used all but $40,000 of the limit.
 */
export const hydrotreater: LowSulfurDieselFactValue = {
  businessKey: REFINERY_KEY,
  gallonsProduced: 1000000,
  qualifiedCosts: 40000000,
  averageDailyRefineryRuns2002: 165000,
  priorYearCredits: 7960000,
  certifiedByIrs: true,
  moreThan1500RefineryEmployees: false,
  deductionReducedOn: "supplies",
};

export const PARTNERSHIP_ID = "caprock-hydrotreating-partners";
export const PARTNERSHIP_EIN = "00-0008896";

/*
 * A partnership that runs a second small refinery: box 15 code AI is its low
 * sulfur diesel credit. Aludra is a limited partner, so her share of box 1 is
 * not self-employment income and box 14 is blank (section 1402(a)(13)). She
 * works more than 500 hours a year in its refinery, so she materially
 * participates (Temp. Reg. 1.469-5T(e)(2), test (1)).
 */
export const caprockK1: PartnershipK1FactValue = {
  form: "1065",
  entityName: "Caprock Hydrotreating Partners LP",
  entityEin: PARTNERSHIP_EIN,
  finalK1: false,
  amendedK1: false,
  publiclyTraded: false,
  partnerType: "limited",
  profitPercent: 10,
  lossPercent: 10,
  capitalPercent: 10,
  boxes: [
    { box: "1", amount: 25000 },
    { box: "15", code: "AI", amount: 3000 },
  ],
};

const holding: K1HoldingFactValue = {
  owner: "taxpayer",
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  partnershipBasisAtStart: 90000,
};

const PAYMENTS: Array<[string, DatedAmountFactValue]> = [
  ["2025-04", { date: "2025-04-15", amount: 55000 }],
  ["2025-06", { date: "2025-06-16", amount: 55000 }],
  ["2025-09", { date: "2025-09-15", amount: 55000 }],
  ["2026-01", { date: "2026-01-15", amount: 55000 }],
];

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ALUDRA_USER_ID, taxYear: ALUDRA_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-27";

export const aludraFacts: TaxFactRow[] = [
  idFact("name.first", ALUDRA.taxpayer.firstName),
  idFact("name.last", ALUDRA.taxpayer.lastName),
  idFact("ssn", ALUDRA.taxpayer.ssn),
  idFact("dob", "09/14/1968"),
  idFact("address.street", ALUDRA.street),
  idFact("address.city", ALUDRA.city),
  idFact("address.state", ALUDRA.state),
  idFact("address.zip", ALUDRA.zip),
  idFact("occupation", "Refinery owner"),
  idFact("phone", "432-555-0196"),
  fact("self_employment", REFINERY_KEY, refinery, "Stated by Aludra: the refinery's 2025 books."),
  fact(
    "self_employment",
    FACILITY_KEY,
    hydrotreater,
    "Stated by Aludra: the facility's 2025 production log, its 2003-2009 cost records, the IRS certification letter and the 2024 return's Form 8896.",
  ),
  fact(
    "k1",
    makePartnershipK1FactKey(PARTNERSHIP_ID),
    caprockK1,
    "Schedule K-1 (Form 1065) (docs/01-schedule-k1-caprock-hydrotreating-partners.pdf).",
  ),
  fact("k1", makeK1HoldingFactKey(PARTNERSHIP_ID), holding, VERBAL),
  ...PAYMENTS.map(([slug, value]) =>
    fact(
      "estimated_payments",
      makeEstimatedTaxPaymentFactKey(slug),
      value,
      `${VERBAL}: Form 1040-ES payment.`,
    ),
  ),
];
