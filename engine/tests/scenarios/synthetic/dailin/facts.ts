/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents: the W-2 fact holds the boxes as the form would print them, and
 * the LIFO election is the taxpayer's own answers.
 */

import {
  makeLifoElectionFactKey,
  makeW2FactKey,
  type LifoElectionFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const DAILIN_USER_ID = "dailin-synthetic";
export const DAILIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";
const VERBAL = "Verbal, 2026-11-28";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: DAILIN_USER_ID,
  taxYear: DAILIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const DAILIN = {
  firstName: "Dailin",
  lastName: "Thornquist",
  ssn: "400-00-0970",
  street: "218 Mesquite Hollow Rd",
  city: "Lubbock",
  state: "TX",
  zip: "79416",
};

const address = { line1: DAILIN.street, city: DAILIN.city, state: DAILIN.state, zip: DAILIN.zip };

/* W-2 from a made-up lumber cooperative, where she works as a buyer. */
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "High Plains Lumber Cooperative",
  employerEin: "00-0000970",
  employerAddress: { line1: "4100 Avenue Q", city: "Lubbock", state: "TX", zip: "79412" },
  employee: { firstName: DAILIN.firstName, lastName: DAILIN.lastName, ssn: DAILIN.ssn, address },
  box1: 58200,
  box2: 5140,
  box3: 58200,
  box4: 3608.4,
  box5: 58200,
  box6: 843.9,
};

/*
 * The made-up election for her hardware store: LIFO from 2025, the specific
 * goods method for bulk fasteners and the dollar-value IPIC method for the
 * rest. Last year's closing inventory was at the lower of cost or market, so
 * lines 6a to 6c restate the opening inventory at cost and spread the
 * adjustment over 3 years.
 */
const election: LifoElectionFactValue = {
  owner: "taxpayer",
  goods: "Hardware, fasteners and hand tools",
  alreadyUsingLifo: false,
  everUsedLifo: false,
  excludedGoods: "Seasonal garden plants and live nursery stock (first-in, first-out at cost)",
  priorClosingAtCost: false,
  beginningAtCost: true,
  adjustmentOverThreeYears: true,
  averageUnitCost: true,
  creditStatementsIssued: true,
  inventoriesAtCost: true,
  agreesToAdjustments: true,
  specificGoods: { incrementCost: "most_recent" },
  dollarValue: { belowMarketGoods: false, poolValueMethod: "ipic", currentYearCost: "average" },
  ipic: {
    method: "double_extension",
    blsTable: "cpi_table_3",
    tenPercentMethod: false,
    representativeMonth: "December (one pool: general hardware)",
    // A hardware store is a retailer, so CPI Table 3 is open to it; it values at cost, not by the retail method.
    retailer: true,
    retailMethod: false,
  },
  irsConsent: false,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: DAILIN_USER_ID, taxYear: DAILIN_TAX_YEAR, suffix, value });

export const dailinFacts: TaxFactRow[] = [
  idFact("name.first", DAILIN.firstName),
  idFact("name.last", DAILIN.lastName),
  idFact("ssn", DAILIN.ssn),
  idFact("dob", "07/09/1981"),
  idFact("address.street", DAILIN.street),
  idFact("address.city", DAILIN.city),
  idFact("address.state", DAILIN.state),
  idFact("address.zip", DAILIN.zip),
  idFact("occupation", "Lumber Buyer"),
  idFact("phone", "806-555-0197"),
  fact("wages", makeW2FactKey("high-plains"), w2, "W-2 from High Plains Lumber Cooperative."),
  fact(
    "self_employment",
    makeLifoElectionFactKey("thornquist-hardware"),
    election,
    `${VERBAL}: she elects LIFO for her hardware store's inventory from 2025 on Form 970.`,
  ),
];
