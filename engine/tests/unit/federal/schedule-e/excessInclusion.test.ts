/*
 * The REMIC fact kind and the excess inclusion floor, as pure functions
 * (facts/kinds/remicResidualInterest.ts, federal/schedule-e/excessInclusion.ts).
 */

import { describe, expect, it } from "vitest";
import {
  getRemicResidualInterestFacts,
  makeRemicResidualInterestFactKey,
  missingRemicAnswers,
  type RemicResidualInterestFact,
} from "../../../../src/facts/index.js";
import {
  excessInclusionFloor,
  type ExcessInclusionInfo,
} from "../../../../src/federal/schedule-e/excessInclusion.js";

const COMPLETE = {
  remicName: "Example REMIC",
  remicEin: "00-0000001",
  excessInclusion: 100.5,
  taxableIncomeOrNetLoss: 200,
  line3bIncome: 0,
};

const row = (key: string, value: unknown, category = "investment_income") => ({
  key,
  value,
  category,
});

/* Only Schedule E's must-file value and the REMICs are read. */
const info = (filesE: boolean, remicResidualInterests?: RemicResidualInterestFact[]) =>
  ({
    mustFile: { "schedule-e": { value: filesE } },
    remicResidualInterests,
  }) as unknown as ExcessInclusionInfo;

describe("REMIC residual interest facts", () => {
  it("reads only remic_residual facts in their category", () => {
    const facts = [
      row("remic_residual.a", COMPLETE),
      row("remic_residual.b", COMPLETE, "other"),
      row("remic_residual.c.d", COMPLETE),
      row("remic_regular.e", COMPLETE),
    ];
    expect(getRemicResidualInterestFacts(facts).map((fact) => fact.key)).toEqual([
      "remic_residual.a",
    ]);
  });

  it("the key maker and the reader agree; the owner defaults to the taxpayer", () => {
    const [fact] = getRemicResidualInterestFacts([
      row(makeRemicResidualInterestFactKey("x"), COMPLETE),
    ]);
    expect(fact.owner).toBe("taxpayer");
    expect(fact.missing).toEqual([]);
  });

  it("names every answer line 38 needs that is unstated or of the wrong type", () => {
    expect(missingRemicAnswers({})).toEqual([
      "remicName",
      "remicEin",
      "excessInclusion",
      "taxableIncomeOrNetLoss",
      "line3bIncome",
    ]);
    const [fact] = getRemicResidualInterestFacts([
      row("remic_residual.a", { ...COMPLETE, remicName: " ", line3bIncome: "12" }),
    ]);
    expect(fact.missing).toEqual(["remicName", "line3bIncome"]);
  });

  it("an excess inclusion below 0 is not an answer", () => {
    expect(missingRemicAnswers({ ...COMPLETE, excessInclusion: -1 })).toEqual(["excessInclusion"]);
  });

  it("a fact that is not an object holds no answer", () => {
    const [fact] = getRemicResidualInterestFacts([row("remic_residual.a", 5)]);
    expect(fact.missing).toHaveLength(5);
  });
});

describe("excess inclusion floor", () => {
  const remics = getRemicResidualInterestFacts([
    row("remic_residual.a", COMPLETE),
    row("remic_residual.b", { ...COMPLETE, excessInclusion: 49.49 }),
  ]);

  it("is the total of column (c), each row rounded as it prints", () => {
    // 100.50 rounds to 101; 49.49 rounds to 49.
    expect(excessInclusionFloor(info(true, remics))).toBe(150);
  });

  it("is undefined with no REMIC, or when Schedule E does not file", () => {
    expect(excessInclusionFloor(info(true))).toBeUndefined();
    expect(excessInclusionFloor(info(false, remics))).toBeUndefined();
  });

  it("waits while an excess inclusion is unstated", () => {
    const open = getRemicResidualInterestFacts([
      row("remic_residual.a", { ...COMPLETE, excessInclusion: undefined }),
    ]);
    expect(excessInclusionFloor(info(true, open))).toBe("waits");
  });
});
