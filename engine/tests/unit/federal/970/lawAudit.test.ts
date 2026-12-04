/*
 * Law-audit findings of Form 970 (docs/law-audit/fixes/970.md): line 19's CPI
 * Table 3 is for a retailer only (F1), and line 21's representative month is
 * not for a retailer using the retail method (F2); 26 CFR 1.472-8(e)(3)(iii)(B).
 */

import { describe, expect, it } from "vitest";
import {
  missingLifoElectionAnswers,
  type LifoIpic,
  type ParsedLifoElection,
} from "../../../../src/facts/index.js";

const ELECTION: ParsedLifoElection = {
  goods: "Hardware",
  alreadyUsingLifo: false,
  everUsedLifo: false,
  excludedGoods: "None",
  priorClosingAtCost: true,
  averageUnitCost: true,
  creditStatementsIssued: false,
  inventoriesAtCost: true,
  agreesToAdjustments: true,
  irsConsent: false,
  dollarValue: {
    belowMarketGoods: false,
    poolValueMethod: "ipic",
    currentYearCost: "most_recent",
  },
};

const withIpic = (ipic: Partial<LifoIpic>) =>
  missingLifoElectionAnswers({
    ...ELECTION,
    ipic: { method: "link_chain", blsTable: "ppi_table_6", tenPercentMethod: false, ...ipic },
  });

describe("970-F1: CPI Table 3 is for retailers", () => {
  it("PPI Table 6 asks nothing more", () => {
    expect(withIpic({})).toEqual([]);
  });

  it("CPI Table 3 asks whether the applicant is a retailer", () => {
    expect(withIpic({ blsTable: "cpi_table_3" })).toEqual(["ipic.retailer"]);
  });

  it("a wholesaler with CPI Table 3: the table is asked again, not printed as is", () => {
    expect(withIpic({ blsTable: "cpi_table_3", retailer: false })).toEqual(["ipic.blsTable"]);
    expect(withIpic({ blsTable: "cpi_table_3", retailer: true })).toEqual([]);
  });
});

describe("970-F2: no representative month with the retail method", () => {
  it("a representative month asks whether the retail method is used", () => {
    expect(withIpic({ representativeMonth: "December" })).toEqual(["ipic.retailMethod"]);
  });

  it("a retailer using the retail method: the month is asked again", () => {
    expect(withIpic({ representativeMonth: "December", retailMethod: true })).toEqual([
      "ipic.representativeMonth",
    ]);
    expect(withIpic({ representativeMonth: "December", retailMethod: false })).toEqual([]);
  });
});
