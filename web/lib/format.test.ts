import { describe, expect, it } from "vitest";
import { formatCompactDollars, formatPlusMinusDollars, formatWholeDollars } from "./format";

describe("dollar formatters", () => {
  it("formats whole dollars with US grouping, sign, and em-dash for null", () => {
    expect(formatWholeDollars(null)).toBe("—");
    expect(formatWholeDollars(0)).toBe("$0");
    expect(formatWholeDollars(192_000)).toBe("$192,000");
    expect(formatWholeDollars(192_000.6)).toBe("$192,001");
    expect(formatWholeDollars(-3_000)).toBe("-$3,000");
  });

  it("formats compact dollar labels across ones, thousands, and millions", () => {
    expect(formatCompactDollars(450)).toBe("$450");
    expect(formatCompactDollars(186_400)).toBe("$186k");
    expect(formatCompactDollars(1_250_000)).toBe("$1.25M");
    expect(formatCompactDollars(-1_400)).toBe("-$1k");
  });

  it("formats signed dollar deltas with explicit + and - prefixes", () => {
    expect(formatPlusMinusDollars(4_210)).toBe("+$4,210");
    expect(formatPlusMinusDollars(-1_400)).toBe("-$1,400");
    expect(formatPlusMinusDollars(0)).toBe("$0");
  });
});
