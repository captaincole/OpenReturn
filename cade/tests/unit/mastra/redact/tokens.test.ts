import { describe, expect, it } from "vitest";
import type { Kind } from "../../../../src/mastra/redact/kinds";
import { Names } from "../../../../src/mastra/redact/tokens";

/* How a new value is named among the ones a filing holds. */

const tokens = (...values: Array<[Kind, string]>) => {
  const names = new Names();
  return values.map(([kind, value]) => names.give(kind, value).token);
};

describe("Names", () => {
  it("numbers the values of each kind from 1", () => {
    expect(tokens(["SSN", "666-12-3456"], ["RTN", "011000015"], ["SSN", "666-65-4321"])).toEqual([
      "[SSN-1]",
      "[RTN-1]",
      "[SSN-2]",
    ]);
  });

  it("gives another spelling of a value its number and the next letter", () => {
    expect(
      tokens(
        ["EIN", "12-3456789"],
        ["EIN", "123456789"],
        ["EIN", "98-7654321"],
        ["EIN", "12 3456789"],
      ),
    ).toEqual(["[EIN-1]", "[EIN-1b]", "[EIN-2]", "[EIN-1c]"]);
    expect(tokens(["ACCT", "A12/47"], ["ACCT", "a12-47"], ["ACCT", "A12/47-01"])).toEqual([
      "[ACCT-1]",
      "[ACCT-1b]",
      "[ACCT-2]",
    ]);
  });

  it("goes on after z", () => {
    const spelled = Array.from({ length: 30 }, (_, index) => `12-3456789${" ".repeat(index)}`);
    const names = tokens(...spelled.map((value): [Kind, string] => ["EIN", `x${value}`]));
    expect(new Set(names).size).toBe(30);
    expect(
      tokens(
        ...spelled.map((value): [Kind, string] => ["ACCT", `4455${"-".repeat(value.length)}66`]),
      ).slice(24, 28),
    ).toEqual(["[ACCT-1y]", "[ACCT-1z]", "[ACCT-1ba]", "[ACCT-1bb]"]);
  });

  /* "Stuart Street" is taken for the house on file; the house is not taken for any house on the street. */
  it("goes past the letter of a spelling that is not taken for this one", () => {
    expect(
      tokens(["ADDR", "2847 Stuart Street"], ["ADDR", "Stuart Street"], ["ADDR", "2847 STUART ST"]),
    ).toEqual(["[ADDR-1]", "[ADDR-1b]", "[ADDR-1c]"]);
  });

  it("joins a taxpayer ID to the SSN or EIN it is, and keeps an account apart", () => {
    expect(
      tokens(
        ["SSN", "666-12-3456"],
        ["TIN", "666123456"],
        ["ACCT", "666123456"],
        ["EIN", "66-6123456"],
      ),
    ).toEqual(["[SSN-1]", "[SSN-1b]", "[ACCT-1]", "[EIN-1]"]);
  });

  /* Neither leaves a letter in a slug. */
  it("keeps two names in another script apart", () => {
    expect(tokens(["NAME", "\u674e\u4f1f"], ["NAME", "\u738b\u82b3"])).toEqual([
      "[NAME-1]",
      "[NAME-2]",
    ]);
    expect(tokens(["NAME", "Jos\u00e9"], ["NAME", "JOSE"], ["NAME", "jos"])).toEqual([
      "[NAME-1]",
      "[NAME-1b]",
      "[NAME-1c]",
    ]);
  });

  it("joins a masked SSN to the one full number it can be", () => {
    expect(tokens(["SSN", "XXX-XX-3826"], ["ITIN", "912-70-3826"], ["SSN", "***-**-3826"])).toEqual(
      ["[SSN-1]", "[SSN-1b]", "[SSN-1c]"],
    );
    expect(tokens(["SSN", "666-47-3826"], ["SSN", "\u2022\u2022\u2022-\u2022\u2022-3826"])).toEqual(
      ["[SSN-1]", "[SSN-1b]"],
    );
    /* Two people whose numbers end alike: the masked one could be either, so it is neither. */
    expect(tokens(["SSN", "666-47-3826"], ["SSN", "666-22-3826"], ["SSN", "XXX-XX-3826"])).toEqual([
      "[SSN-1]",
      "[SSN-2]",
      "[SSN-3]",
    ]);
  });
});
