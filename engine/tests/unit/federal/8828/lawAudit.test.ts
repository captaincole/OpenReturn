/*
 * Law-audit finding 8828-F1 (docs/law-audit/fixes/8828.md): line 15 adds Form
 * 1040 line 2a, the tax-exempt interest. A gap there is read as one by the
 * engine's rule (gapsOnRead); a line 2a that waits for a K-1 must not be $0.
 */

import { describe, expect, it } from "vitest";
import type { Form8828FilingInfo } from "../../../../src/federal/8828/filingInfo.js";
import { taxExemptInterestOf } from "../../../../src/federal/8828/results.js";

const info = (receipt?: object) =>
  ({ passThroughTaxExemptInterest: receipt }) as unknown as Form8828FilingInfo;

describe("8828-F1: line 15's tax-exempt interest", () => {
  it("$4,000 on line 2a is added", () => {
    expect(taxExemptInterestOf({ "form-1040.line.2a": 4000 }, info())).toBe(4000);
  });

  it("no tax-exempt interest: 0", () => {
    expect(taxExemptInterestOf({}, info())).toBe(0);
  });

  it("a K-1's tax-exempt interest waits: line 15 waits, not $4,000 of interest dropped", () => {
    const waiting = info({ kind: "waiting", factKeys: ["k1.example"] });
    expect(taxExemptInterestOf({ "form-1040.line.2a": undefined }, waiting)).toBeUndefined();
  });
});
