/*
 * A made-up taxpayer (README.md): every name and amount is invented. The W-2 is
 * the boxes as the document would print them; the shop and the fourplex are what
 * she states from their books; the carryforward is what she reads from her 2024
 * Schedule C (Form 8995-A) line 6.
 */

import {
  makeBusinessFactKey,
  makeRentalFactKey,
  makeW2FactKey,
  QBI_LOSS_CARRYFORWARD_KEY,
  RENTAL_KEYS,
  type BusinessFactValue,
  type RentalFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const IVARA_USER_ID = "ivara-synthetic";
export const IVARA_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";
const VERBAL = "Verbal, 2026-12-01";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: IVARA_USER_ID,
  taxYear: IVARA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const IVARA = {
  firstName: "Ivara",
  lastName: "Quenwick",
  ssn: "400-00-8995",
  street: "2716 Live Oak Bend",
  city: "Austin",
  state: "TX",
  zip: "78745",
};

const address = { line1: IVARA.street, city: IVARA.city, state: IVARA.state, zip: IVARA.zip };
const shop = { street: IVARA.street, city: IVARA.city, state: IVARA.state, zip: IVARA.zip };

// Her salary as a civil engineer (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Pedernales Structural Design Inc",
  employerEin: "00-0008995",
  employerAddress: { line1: "800 Barton Springs Road", city: "Austin", state: "TX", zip: "78704" },
  employee: { firstName: IVARA.firstName, lastName: IVARA.lastName, ssn: IVARA.ssn, address },
  box1: 260000,
  box2: 52000,
  box3: 176100,
  box4: 10918.2,
  box5: 260000,
  box6: 3770,
  box13: { retirementPlan: false },
};

/* A cabinet shop with two employees (row a): the larger business. */
const cabinetry: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Custom cabinet making",
  code: "337110",
  name: "Ridgeline Cabinetry",
  address: shop,
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 180000,
  expenses: { wages: 60000, supplies: 30000, rentOtherProperty: 12000 },
  allInvestmentAtRisk: true,
  specifiedService: false,
  w2WagesPaid: 60000,
  qualifiedPropertyUbia: 40000,
};

/*
 * A fourplex she rents out as a trade or business (row b): she says it is a QBI
 * trade or business. Its income is passive; no passive loss limits it. The
 * building's UBIA is its cost.
 */
const fourplex: RentalFactValue = {
  owner: "taxpayer",
  propertyType: "multi_family",
  address: { street: "1408 Cedar Elm Lane", city: "Austin", state: "TX", zip: "78745" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 42000,
  expenses: { insurance: 3000, repairs: 4000, taxes: 5000 },
  activeParticipation: true,
  materiallyParticipated: false,
  allInvestmentAtRisk: true,
  priorYearUnallowedLoss: 0,
  disposedOfEntirely: false,
  qualifiedBusiness: true,
  tradeOrBusiness: true,
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 300000,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: IVARA_USER_ID, taxYear: IVARA_TAX_YEAR, suffix, value });

export const ivaraFacts: TaxFactRow[] = [
  idFact("name.first", IVARA.firstName),
  idFact("name.last", IVARA.lastName),
  idFact("ssn", IVARA.ssn),
  idFact("dob", "06/14/1981"),
  idFact("address.street", IVARA.street),
  idFact("address.city", IVARA.city),
  idFact("address.state", IVARA.state),
  idFact("address.zip", IVARA.zip),
  idFact("occupation", "Civil engineer"),
  idFact("phone", "512-555-0189"),
  fact("wages", makeW2FactKey("pedernales-structural"), w2, "W-2 from Pedernales Structural."),
  fact(
    "self_employment",
    makeBusinessFactKey("ridgeline-cabinetry"),
    cabinetry,
    `${VERBAL}: the shop's books.`,
  ),
  fact("rental", makeRentalFactKey("cedar-elm-fourplex"), fourplex, `${VERBAL}: rent ledger.`),
  fact("rental", RENTAL_KEYS.realEstateProfessional, false, VERBAL),
  fact("rental", RENTAL_KEYS.paymentsRequire1099, false, VERBAL),
  fact(
    "self_employment",
    QBI_LOSS_CARRYFORWARD_KEY,
    24000,
    `${VERBAL}: her 2024 Schedule C (Form 8995-A) line 6, from a candle business she closed in 2024.`,
  ),
];
