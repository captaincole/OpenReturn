import { describe, expect, it } from "vitest";
import { bindingKind } from "../../src/index.js";

describe("bindingKind", () => {
  it("tells a binding from a line with no binding", () => {
    expect(bindingKind("form-8959.0.line.1_medicare_wages_tips")).toBe("binding");
    /* Form 1040's unsupported list is empty: the fiscal-year space is blank by rule. */
    expect(bindingKind("form-1040.header.tax_year_beginning")).toBe("binding");
    expect(bindingKind("form-8959.0.line.no_such_line")).toBeUndefined();
  });
});
