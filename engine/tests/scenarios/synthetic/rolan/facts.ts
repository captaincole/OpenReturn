/*
 * A made-up taxpayer (README.md): single, a full-year California resident in
 * Oakland. A W-2, a licensed cannabis event business run as a sole
 * proprietor that the DCC approved for its equity fee waiver, and a
 * partnership that passes a Cannabis Equity Tax Credit through. Every name,
 * number and address is invented. The DCC approval, the K-1 statement and
 * the 2024 FTB 3821 forms are stated answers: no official document holds
 * them for the engine. The K-1's income is left out on purpose: the engine
 * has no California K-1, so the scenario tests the credit alone.
 */

import {
  CA_CANNABIS_EQUITY_KEYS,
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  makeBusinessFactKey,
  makeCaCannabisActivityFactKey,
  makeCaCannabisEquityPassThroughFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type CaCannabisActivityFactValue,
  type CaCannabisEquityLicenseeFactValue,
  type CaCannabisEquityPassThroughFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const ROLAN_USER_ID = "rolan-synthetic";
export const ROLAN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";
const HOME = { line1: "2318 Fruitvale Ave", city: "Oakland", state: "CA", zip: "94601" };
const TAXPAYER = { firstName: "Rolan", lastName: "Quillfeather", ssn: "400-00-3821" };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: ROLAN_USER_ID,
  taxYear: ROLAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: ROLAN_USER_ID, taxYear: ROLAN_TAX_YEAR, suffix, value });

/* A W-2 as a logistics planner at a port operator. */
const portW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Estuary Harbor Logistics",
  employerEin: "12-3453821",
  employerAddress: { line1: "530 Water St", city: "Oakland", state: "CA", zip: "94607" },
  employee: { ...TAXPAYER, address: HOME },
  box1: 118000,
  box2: 38000,
  box3: 118000,
  box4: 7316,
  box5: 118000,
  box6: 1711,
  box14: [{ label: "CA SDI", amount: 1416 }],
  box15: "CA",
  box16: 118000,
  box17: 7400,
};

export const EVENTS_ID = "quillfeather-gatherings";
export const EVENTS_KEY = makeBusinessFactKey(EVENTS_ID);

/*
 * The business holds a DCC cannabis event organizer license: it runs
 * licensed tasting events and sells no goods.
 */
const events: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Cannabis event organizer",
  code: "711300",
  name: "Quillfeather Gatherings",
  address: { street: "1420 International Blvd", city: "Oakland", state: "CA", zip: "94606" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 96000,
  expenses: {
    advertising: 4200,
    insurance: 3600,
    legalAndProfessional: 2800,
    rentOtherProperty: 14400,
    supplies: 5000,
    taxesAndLicenses: 2500,
    utilities: 1500,
  },
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

/* FTB 4197's CBIS row: the licensed activity generates no credit other than FTB 3821's. */
const eventsActivity: CaCannabisActivityFactValue = {
  businessKey: EVENTS_KEY,
  creditsGenerated: 0,
};

/* FTB 3821 Part I and line 1: the DCC approved the fee waiver for the license period that began in March 2025. */
const licensee: CaCannabisEquityLicenseeFactValue = {
  licenseeName: "Quillfeather Gatherings",
  licenseNumber: "CEO14-0003821-LIC",
  feeReliefApprovedForPeriod: true,
};

/* A second FTB 3821: the partnership's statement attached to its Schedule K-1 (565). */
const tideCredit: CaCannabisEquityPassThroughFactValue = {
  licenseeName: "Emerald Tide Collective LP",
  licenseNumber: "C11-0000821-LIC",
  credit: 2500,
  carryover: 400,
};

export const rolanFacts: TaxFactRow[] = [
  idFact("name.first", TAXPAYER.firstName),
  idFact("name.last", TAXPAYER.lastName),
  idFact("ssn", TAXPAYER.ssn),
  idFact("dob", "06/14/1988"),
  idFact("address.street", HOME.line1),
  idFact("address.city", HOME.city),
  idFact("address.state", HOME.state),
  idFact("address.zip", HOME.zip),
  idFact("address.county", "Alameda"),
  idFact("occupation", "Logistics planner"),
  idFact("phone", "510-555-0382"),
  fact("wages", makeW2FactKey("estuary-harbor"), portW2, "W-2 from Estuary Harbor Logistics."),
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
  fact("self_employment", EVENTS_KEY, events, `${VERBAL}: the business's books.`),
  fact(
    "other",
    makeCaCannabisActivityFactKey(EVENTS_ID),
    eventsActivity,
    `${VERBAL}: the business holds a CA MAUCRSA event organizer license.`,
  ),
  fact(
    "state_local_tax",
    CA_CANNABIS_EQUITY_KEYS.licensee,
    licensee,
    `${VERBAL}: the DCC license and its fee waiver approval letter.`,
  ),
  fact("other", CA_CANNABIS_EQUITY_KEYS.carryover, 1800, "His filed 2024 FTB 3821, line 6."),
  fact(
    "state_local_tax",
    makeCaCannabisEquityPassThroughFactKey("emerald-tide"),
    tideCredit,
    "Statement attached to the Schedule K-1 (565) from Emerald Tide Collective LP; his 2024 FTB 3821 for it, line 6.",
  ),
];
