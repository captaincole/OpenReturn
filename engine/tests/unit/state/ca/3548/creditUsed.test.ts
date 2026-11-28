/*
 * FTB 3548's credit offered to Schedule P (540): the cases of the whole return
 * a scenario does not reach (a Form 540NR return, a tax over $5,000,000).
 */

import { describe, expect, it } from "vitest";
import {
  disabledAccessCreditOffered,
  disabledAccessLines,
} from "../../../../../src/state/ca/3548/creditUsed.js";
import type { Form3548FilingInfo } from "../../../../../src/state/ca/3548/filingInfo.js";
import { ownCreditLines } from "../../../../../src/state/ca/3548/lines.js";

const resolution = (value: boolean) => ({ value, rule: "test" }) as never;

function infoWith(forms: Record<string, boolean>): Form3548FilingInfo {
  return {
    mustFile: Object.fromEntries(
      Object.entries(forms).map(([formId, value]) => [formId, resolution(value)]),
    ),
    form3548: {
      own: ownCreditLines(740),
      hasOwnExpenditures: true,
      ownThroughSmllc: false,
      passThroughRows: [],
      carryover: 0,
    },
  } as Form3548FilingInfo;
}

const readLine35 = (amount: number) => (fieldId: string) =>
  fieldId === "form-540.line.35_total_tax_after_credits" ? amount : undefined;
const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

describe("FTB 3548 credit offered", () => {
  it("is line 8 on Form 540 with a tax of $5,000,000 or less", () => {
    const info = infoWith({ "form-3548": true, "form-540": true });
    expect(disabledAccessLines(info)).toMatchObject({ line4: 125, line6: 125, line8: 125 });
    expect(disabledAccessCreditOffered(readLine35(5_000_000), info)).toBe(125);
  });

  it("is a gap above $5,000,000 of tax, where the business credit limit can bind", () => {
    const info = infoWith({ "form-3548": true, "form-540": true });
    expect(reasonOf(disabledAccessCreditOffered(readLine35(5_000_001), info))).toContain(
      "$5,000,000",
    );
  });

  it("is a gap on a Form 540NR return, and 0 when FTB 3548 does not file", () => {
    const nonresident = infoWith({ "form-3548": true, "form-540nr": true });
    expect(reasonOf(disabledAccessCreditOffered(readLine35(1000), nonresident))).toContain("540NR");
    expect(disabledAccessCreditOffered(readLine35(1000), infoWith({ "form-540": true }))).toBe(0);
  });
});
