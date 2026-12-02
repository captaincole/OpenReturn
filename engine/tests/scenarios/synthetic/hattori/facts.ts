/*
 * A made-up taxpayer (README.md): every name and amount is invented. The W-2
 * and the 1099-DIV have no PDF: their facts are the boxes as they would print
 * them. The business amounts and the REIT/PTP loss carried from 2024 are what
 * she states from her books and her 2024 return.
 */

import {
  QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY,
  makeBusinessFactKey,
  makeDividendFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type DividendFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const HATTORI_USER_ID = "hattori-integration";
export const HATTORI_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: HATTORI_USER_ID,
  taxYear: HATTORI_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const HATTORI = {
  firstName: "Hattori",
  lastName: "Senmarel",
  ssn: "400-00-8995",
  street: "418 Cedar Terrace",
  city: "Tacoma",
  state: "WA",
  zip: "98403",
};

const address = {
  line1: HATTORI.street,
  city: HATTORI.city,
  state: HATTORI.state,
  zip: HATTORI.zip,
};

/* Her part-time job at a nursery. Washington has no income tax: no state boxes. */
const nurseryW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Puget Greenhouse Supply Inc.",
  employerEin: "00-0008995",
  employerAddress: { line1: "2200 Portland Avenue", city: "Tacoma", state: "WA", zip: "98421" },
  employee: { firstName: HATTORI.firstName, lastName: HATTORI.lastName, ssn: HATTORI.ssn, address },
  box1: 50000,
  box2: 6000,
  box3: 50000,
  box4: 3100,
  box5: 50000,
  box6: 725,
};

/* Her landscape design business (Schedule C, material participation), cash method. */
const landscapeDesign: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Landscape design",
  code: "541320",
  name: "Senmarel Garden Design",
  address: { street: "418 Cedar Terrace", city: "Tacoma", state: "WA", zip: "98403" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 120000,
  expenses: { supplies: 18000, insurance: 4000, utilities: 3000 },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

/* A REIT fund: box 5 section 199A dividends are part of box 1a and not part of box 1b. */
const reitFund: DividendFactValue = {
  payerName: "Kandor Realty Income Fund",
  payerTin: "00-0008996",
  box1a: 8000,
  box1b: 1500,
  box5: 6000,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: HATTORI_USER_ID, taxYear: HATTORI_TAX_YEAR, suffix, value });

export const hattoriFacts: TaxFactRow[] = [
  idFact("name.first", HATTORI.firstName),
  idFact("name.last", HATTORI.lastName),
  idFact("ssn", HATTORI.ssn),
  idFact("dob", "06/08/1979"),
  idFact("address.street", HATTORI.street),
  idFact("address.city", HATTORI.city),
  idFact("address.state", HATTORI.state),
  idFact("address.zip", HATTORI.zip),
  idFact("occupation", "Landscape designer"),
  idFact("phone", "253-555-0188"),
  fact(
    "wages",
    makeW2FactKey("puget-greenhouse"),
    nurseryW2,
    "W-2 from Puget Greenhouse Supply Inc.",
  ),
  fact(
    "self_employment",
    makeBusinessFactKey("senmarel-garden-design"),
    landscapeDesign,
    "Stated by Hattori: her landscape design business, from its 2025 books.",
  ),
  fact(
    "investment_income",
    makeDividendFactKey("kandor-realty"),
    reitFund,
    "1099-DIV from Kandor Realty Income Fund.",
  ),
  fact(
    "other",
    QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY,
    2500,
    "Stated by Hattori: line 17 of her 2024 Form 8995, a REIT/PTP loss of $2,500 carried to 2025.",
  ),
];
