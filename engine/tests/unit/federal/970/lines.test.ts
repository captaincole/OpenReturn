/*
 * Form 970's pure rules (federal/970/lines.ts) and the answers its fact needs
 * (facts/kinds/lifoElection.ts). The form has no published example with
 * numbers: the tests check each stated rule and each edge of a text box.
 */

import { describe, expect, it } from "vitest";
import {
  getLifoElectionFacts,
  missingLifoElectionAnswers,
  type ParsedLifoElection,
} from "../../../../src/facts/index.js";
import {
  BOX_CHARACTERS,
  LINE_1_DATE,
  POOL_VALUE_METHOD_TEXT,
  boxTextOf,
  choiceBox,
  line6Answers,
  partVOf,
  poolValueMethodText,
  yesNoOf,
} from "../../../../src/federal/970/lines.js";

/* Every answer of Parts I, II and VI, and the specific goods method. */
const COMPLETE: ParsedLifoElection = {
  goods: "Hardware",
  alreadyUsingLifo: false,
  everUsedLifo: false,
  excludedGoods: "None",
  priorClosingAtCost: true,
  averageUnitCost: true,
  creditStatementsIssued: false,
  inventoriesAtCost: true,
  agreesToAdjustments: true,
  specificGoods: { incrementCost: "average" },
  irsConsent: false,
};

const DOLLAR_VALUE = {
  belowMarketGoods: false,
  poolValueMethod: "double_extension",
  currentYearCost: "most_recent",
} as const;

describe("Form 970 line 1 date", () => {
  it("is the end of this return's year, December 31, 2025, over the line's two boxes", () => {
    expect(LINE_1_DATE).toEqual({ month: "December", dayAndYear: "31, 2025" });
  });
});

describe("Form 970 text boxes", () => {
  it("a text that fits one box stays in it", () => {
    expect(boxTextOf("Hardware", BOX_CHARACTERS.line1Goods)).toEqual({
      kind: "boxes",
      boxes: ["Hardware"],
    });
  });

  it("a text of exactly the box's characters fits; one more needs a statement", () => {
    const forty = "a".repeat(40);
    expect(boxTextOf(forty, BOX_CHARACTERS.line1Goods)).toEqual({ kind: "boxes", boxes: [forty] });
    expect(boxTextOf(`${forty} b`, BOX_CHARACTERS.line1Goods)).toEqual({ kind: "statement" });
  });

  it("line 5 starts in the short box and runs on in the row below", () => {
    const fitted = boxTextOf("Seasonal garden plants", BOX_CHARACTERS.line5ExcludedGoods);
    expect(fitted).toEqual({ kind: "boxes", boxes: ["Seasonal", "garden plants"] });
  });

  it("line 16's two boxes hold the IPIC method's name", () => {
    const fitted = boxTextOf(POOL_VALUE_METHOD_TEXT.ipic, BOX_CHARACTERS.line16PoolValueMethod);
    expect(fitted).toEqual({
      kind: "boxes",
      boxes: ["Inventory price", "index computation (IPIC) method"],
    });
  });

  it("a first word longer than the short box leaves it empty and starts in the row below", () => {
    expect(boxTextOf("Electronics and appliances", BOX_CHARACTERS.line5ExcludedGoods)).toEqual({
      kind: "boxes",
      boxes: ["", "Electronics and appliances"],
    });
    const other = "Simplified dollar-value method";
    expect(boxTextOf(other, BOX_CHARACTERS.line16PoolValueMethod)).toEqual({
      kind: "boxes",
      boxes: ["Simplified", "dollar-value method"],
    });
    const longWord = "Consignment-merchandise-held";
    expect(boxTextOf(`${longWord} for others`, BOX_CHARACTERS.line16PoolValueMethod)).toEqual({
      kind: "boxes",
      boxes: ["", `${longWord} for others`],
    });
  });

  it("a word longer than the last box needs a statement, not a cut", () => {
    expect(boxTextOf("a".repeat(41), BOX_CHARACTERS.line1Goods)).toEqual({ kind: "statement" });
  });

  it("a text longer than both boxes needs a statement", () => {
    const long = Array.from({ length: 30 }, () => "word").join(" ");
    expect(boxTextOf(long, BOX_CHARACTERS.line5ExcludedGoods)).toEqual({ kind: "statement" });
  });
});

describe("Form 970 line 16 text", () => {
  it("names each listed method and prints the taxpayer's name for another", () => {
    expect(poolValueMethodText("double_extension", undefined)).toBe("Double-extension method");
    expect(poolValueMethodText("link_chain", undefined)).toBe("Link-chain method");
    expect(poolValueMethodText("index", undefined)).toBe("Index method");
    expect(poolValueMethodText("other", "Simplified dollar-value method")).toBe(
      "Simplified dollar-value method",
    );
    expect(poolValueMethodText(undefined, "ignored")).toBeUndefined();
  });
});

describe("Form 970 boxes", () => {
  it("a Yes/No pair checks the box of the answer and leaves both blank with none", () => {
    expect(yesNoOf(true)).toEqual({ yes: true, no: undefined });
    expect(yesNoOf(false)).toEqual({ yes: undefined, no: true });
    expect(yesNoOf(undefined)).toEqual({ yes: undefined, no: undefined });
  });

  it("a list checks only the chosen box", () => {
    expect(choiceBox("average", "average")).toBe(true);
    expect(choiceBox("average", "other")).toBeUndefined();
    expect(choiceBox(undefined, "other")).toBeUndefined();
  });
});

describe("Form 970 lines 6b and 6c", () => {
  it("6a Yes asks neither", () => {
    const value = {
      priorClosingAtCost: true,
      beginningAtCost: true,
      adjustmentOverThreeYears: true,
    };
    expect(line6Answers(value)).toEqual({ line6b: undefined, line6c: undefined });
  });

  it("6a No asks 6b; 6b No does not ask 6c", () => {
    const value = {
      priorClosingAtCost: false,
      beginningAtCost: false,
      adjustmentOverThreeYears: true,
    };
    expect(line6Answers(value)).toEqual({ line6b: false, line6c: undefined });
  });

  it("6a No and 6b Yes ask 6c", () => {
    const value = {
      priorClosingAtCost: false,
      beginningAtCost: true,
      adjustmentOverThreeYears: false,
    };
    expect(line6Answers(value)).toEqual({ line6b: true, line6c: false });
  });
});

describe("Form 970 Part V", () => {
  it("prints only for a pool valued by IPIC", () => {
    const ipic = { method: "link_chain", blsTable: "ppi_table_6", tenPercentMethod: true } as const;
    expect(partVOf({ dollarValue: { poolValueMethod: "ipic" }, ipic })).toEqual(ipic);
    expect(partVOf({ dollarValue: { poolValueMethod: "index" }, ipic })).toBeUndefined();
    expect(partVOf({ ipic })).toBeUndefined();
  });
});

describe("Form 970 answers the election needs", () => {
  it("a complete election needs nothing more", () => {
    expect(missingLifoElectionAnswers(COMPLETE)).toEqual([]);
  });

  it("Parts I, II and VI are always needed", () => {
    expect(missingLifoElectionAnswers({ specificGoods: { incrementCost: "other" } })).toEqual([
      "goods",
      "alreadyUsingLifo",
      "everUsedLifo",
      "excludedGoods",
      "priorClosingAtCost",
      "averageUnitCost",
      "creditStatementsIssued",
      "inventoriesAtCost",
      "agreesToAdjustments",
      "irsConsent",
    ]);
  });

  it("6a No needs 6b, and 6b Yes needs 6c", () => {
    expect(missingLifoElectionAnswers({ ...COMPLETE, priorClosingAtCost: false })).toEqual([
      "beginningAtCost",
    ]);
    const restated = { ...COMPLETE, priorClosingAtCost: false, beginningAtCost: true };
    expect(missingLifoElectionAnswers(restated)).toEqual(["adjustmentOverThreeYears"]);
  });

  it("at least one method part is needed", () => {
    expect(missingLifoElectionAnswers({ ...COMPLETE, specificGoods: undefined })).toEqual([
      "specificGoods or dollarValue",
    ]);
  });

  it("an 'other' line 16 method needs its name", () => {
    const other = {
      ...COMPLETE,
      dollarValue: { ...DOLLAR_VALUE, poolValueMethod: "other" as const },
    };
    expect(missingLifoElectionAnswers(other)).toEqual(["dollarValue.poolValueMethodDescription"]);
  });

  it("an IPIC pool needs Part V, and Part V needs an IPIC pool", () => {
    const ipicPool = {
      ...COMPLETE,
      dollarValue: { ...DOLLAR_VALUE, poolValueMethod: "ipic" as const },
    };
    expect(missingLifoElectionAnswers(ipicPool)).toEqual(["ipic"]);
    expect(missingLifoElectionAnswers({ ...ipicPool, ipic: {} })).toEqual([
      "ipic.method",
      "ipic.blsTable",
      "ipic.tenPercentMethod",
    ]);
    const stray = { ...COMPLETE, ipic: { method: "link_chain" as const } };
    expect(missingLifoElectionAnswers(stray)).toEqual(["ipic"]);
  });

  it("an answer of the wrong type is left out, so it is missing", () => {
    const [fact] = getLifoElectionFacts([
      {
        key: "lifo_election.store",
        category: "self_employment",
        value: {
          ...COMPLETE,
          goods: "  ",
          irsConsent: "no",
          specificGoods: { incrementCost: "fifo" },
        },
      },
    ]);
    expect(fact.owner).toBe("taxpayer");
    expect(fact.missing).toEqual(["goods", "irsConsent", "specificGoods.incrementCost"]);
  });

  it("reads only lifo_election facts in their category", () => {
    const rows = [
      { key: "lifo_election.a", category: "self_employment", value: COMPLETE },
      { key: "lifo_election.b", category: "other", value: COMPLETE },
      { key: "lifo_election.c.d", category: "self_employment", value: COMPLETE },
    ];
    expect(getLifoElectionFacts(rows).map((fact) => fact.key)).toEqual(["lifo_election.a"]);
  });
});
