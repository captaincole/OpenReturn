/*
 * Law audit finding 540nr-F26: line 13 is "Federal Adjusted Gross Income (AGI)
 * from federal Form 1040, 1040-SR, or 1040-NR, line 11b"
 * (ca-540nr-booklet-2025::sec::line-13::b01). Form 1040 line 11b is blank
 * only while its line 9 waits for an answer, so line 13 waits with it: a
 * blank read as $0 would figure every later line on no income.
 */

import { describe, expect, it } from "vitest";
import type { FormAccessor } from "../../../../../src/defineForm.js";
import type { Form540NRFilingInfo } from "../../../../../src/state/ca/540nr/filingInfo.js";
import { line13FederalAgi } from "../../../../../src/state/ca/540nr/taxableIncome.js";
import type { Form540NR } from "../../../../../src/state/ca/540nr/types.js";

const formWith = (federalAgi: number | undefined) =>
  ({ "form-1040.line.11b": federalAgi }) as unknown as FormAccessor<Form540NR>;
const info = { mustFile: {} } as Form540NRFilingInfo;

describe("line 13: Form 1040 line 11b", () => {
  it("takes the federal AGI", () => {
    expect(line13FederalAgi(formWith(100000), info)).toBe(100000);
  });
  it("takes a federal AGI of 0 or below", () => {
    expect(line13FederalAgi(formWith(-2500), info)).toBe(-2500);
  });
  it("waits while Form 1040 line 11b waits, not $0", () => {
    expect(line13FederalAgi(formWith(undefined), info)).toBeUndefined();
  });
});

describe("line 13 with no Form 1040", () => {
  it("is a gap that names the missing federal line, not $0", () => {
    const noFederal = { mustFile: { "form-1040": { ok: true, value: false } } };
    expect(line13FederalAgi(formWith(undefined), noFederal as never)).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining("line 11b"),
    });
  });
});
