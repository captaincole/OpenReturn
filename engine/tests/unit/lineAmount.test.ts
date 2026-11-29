import { describe, expect, it } from "vitest";
import { isUnsupported, sumWhenAllKnown } from "../../src/lineAmount.js";
import { unsupported } from "../../src/types.js";

describe("sumWhenAllKnown", () => {
  it("adds the amounts when each one is a number", () => {
    expect(sumWhenAllKnown(33467, 0, 0, 0, 7718)).toBe(41185);
  });

  it("is blank when one amount waits for an answer", () => {
    expect(sumWhenAllKnown(33467, undefined, 0)).toBeUndefined();
  });

  it("is the gap when the engine cannot compute one amount", () => {
    const gap = unsupported("Form 8621: this fund is not computed.");
    expect(sumWhenAllKnown(33467, gap, 0)).toBe(gap);
  });

  it("is the gap, not blank, when one amount waits and another is a gap", () => {
    const gap = unsupported("Form 8621: this fund is not computed.");
    expect(sumWhenAllKnown(33467, undefined, gap)).toBe(gap);
  });

  it("is the first gap in the order given", () => {
    const first = unsupported("first");
    expect(sumWhenAllKnown(first, unsupported("second"))).toBe(first);
  });
});

describe("isUnsupported", () => {
  it("is true only for an engine gap", () => {
    expect(isUnsupported(unsupported("a reason"))).toBe(true);
    expect(isUnsupported(undefined)).toBe(false);
    expect(isUnsupported(0)).toBe(false);
    expect(isUnsupported(null)).toBe(false);
  });
});
