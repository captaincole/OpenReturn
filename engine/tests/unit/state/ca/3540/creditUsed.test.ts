/*
 * FTB 3540 column (d) on its own, with a stand-in reader for the other
 * forms' fields: the Schedule P (540) line found by its code, the tax-left
 * rule without Schedule P (540), and each gap.
 */

import { describe, expect, it } from "vitest";
import {
  repealedCreditsOffered,
  repealedCreditsUsed,
  repealedCreditsUsedTotal,
  repealedSectionB2RowCount,
  sectionCUsed,
} from "../../../../../src/state/ca/3540/creditUsed.js";
import type { Form3540FilingInfo } from "../../../../../src/state/ca/3540/filingInfo.js";

const filed = (...formIds: string[]) =>
  Object.fromEntries(formIds.map((formId) => [formId, { value: true }]));

function infoWith(
  rows: Array<[string, number | undefined]>,
  forms: string[] = ["form-540", "form-3540"],
  extra: Partial<Form3540FilingInfo> = {},
): Form3540FilingInfo {
  return {
    mustFile: filed(...forms),
    repealedCredits: rows.map(([code, carryover]) => ({
      factKey: `ca_repealed_credit.carryover.${code}`,
      code,
      carryover,
    })),
    ...extra,
  } as unknown as Form3540FilingInfo;
}

const reader =
  (fields: Record<string, unknown>) =>
  (fieldId: string): unknown =>
    fields[fieldId];

const LINE_35 = "form-540.line.35_total_tax_after_credits";

const reasonOf = (value: unknown) => (value as { reason?: string }).reason ?? "";

describe("FTB 3540 column (d) with Schedule P (540)", () => {
  const info = infoWith(
    [
      ["240", 3200],
      ["196", 15000],
    ],
    ["form-540", "form-3540", "schedule-p"],
  );

  it("reads column (b) of the credit's Schedule P line, the first after the other forms' credits", () => {
    const read = reader({
      [LINE_35]: 30000,
      "schedule-p.2.part3.6_credit_used_col_b": 1800,
      "schedule-p.3.part3.16_credit_used_col_b": 15000,
    });
    const used = repealedCreditsUsed(read, info);
    expect(used).toEqual([
      {
        code: "240",
        name: "Main Street Small Business Tax",
        section: "A2",
        available: 3200,
        used: 1800,
      },
      {
        code: "196",
        name: "Commercial Solar Electric System",
        section: "B2",
        available: 15000,
        used: 15000,
      },
    ]);
    expect(repealedCreditsUsedTotal(read, info)).toBe(16800);
  });

  it("waits while a Schedule P line is not figured, fills line 9 for a fourth credit, and is a gap on a fifth", () => {
    expect(repealedCreditsUsed(reader({ [LINE_35]: 30000 }), info)).toBeUndefined();
    const four = infoWith(
      ["240", "241", "203", "189"].map((code) => [code, 100]),
      ["form-540", "form-3540", "schedule-p"],
    );
    const readFour = reader({
      [LINE_35]: 30000,
      "schedule-p.2.part3.6_credit_used_col_b": 100,
      "schedule-p.2.part3.7_credit_used_col_b": 100,
      "schedule-p.2.part3.8_credit_used_col_b": 100,
      "schedule-p.2.part3.9_credit_used_col_b": 100,
    });
    expect(repealedCreditsUsedTotal(readFour, four)).toBe(400);

    const five = infoWith(
      ["240", "241", "203", "189", "161"].map((code) => [code, 100]),
      ["form-540", "form-3540", "schedule-p"],
    );
    expect(reasonOf(repealedCreditsUsed(readFour, five))).toContain("lines 6 to 9");
  });

  it("takes the Section B2 part of a solar energy credit; Section C's part reduces AMT", () => {
    const solar = infoWith([["180", 9000]], ["form-540", "form-3540", "schedule-p"]);
    const fields = {
      [LINE_35]: 30000,
      "schedule-p.3.part3.16_credit_used_col_b": 4000,
      "schedule-p.3.part3.23_solar_energy_carryover_credit_used_col_b": 1200,
    };
    // Form 540 lines 43 to 45 take the Section B2 part only; line 61 takes the AMT Section C leaves.
    expect(repealedCreditsUsedTotal(reader(fields), solar)).toBe(4000);
    expect(sectionCUsed(reader(fields), solar, "180")).toBe(1200);
    expect(sectionCUsed(reader(fields), solar, "181")).toBe(0);
    expect(sectionCUsed(reader(fields), infoWith([["180", 9000]]), "180")).toBe(0);
  });
});

describe("FTB 3540 column (d) without Schedule P (540)", () => {
  it("takes each Section B2 credit in turn up to the tax left", () => {
    const info = infoWith([
      ["196", 2600],
      ["185", 4100],
    ]);
    const used = repealedCreditsUsed(reader({ [LINE_35]: 4684 }), info);
    expect((used as Array<{ used: number }>).map((credit) => credit.used)).toEqual([2600, 2084]);
    expect(repealedCreditsUsedTotal(reader({ [LINE_35]: 1000 }), info)).toBe(1000);
    expect(repealedCreditsUsedTotal(reader({ [LINE_35]: 0 }), info)).toBe(0);
  });

  it("is a gap for a Section A2 or Section C credit: it needs Schedule P (540)", () => {
    for (const code of ["203", "181"]) {
      const result = repealedCreditsUsed(reader({ [LINE_35]: 9000 }), infoWith([[code, 500]]));
      expect(reasonOf(result)).toContain("Schedule P (540) does not file");
    }
  });

  it("waits for Form 540 line 35 and for a carryover not stated", () => {
    expect(repealedCreditsUsed(reader({}), infoWith([["196", 500]]))).toBeUndefined();
    expect(
      repealedCreditsUsed(reader({ [LINE_35]: 900 }), infoWith([["196", undefined]])),
    ).toBeUndefined();
  });
});

describe("FTB 3540 gaps of the whole return", () => {
  const read = reader({ [LINE_35]: 9000 });

  it("takes nothing with no FTB 3540", () => {
    expect(repealedCreditsUsedTotal(read, infoWith([["196", 500]], ["form-540"]))).toBe(0);
    expect(repealedSectionB2RowCount(read, infoWith([], ["form-540"]))).toBe(0);
  });

  it("names a corporation-only code and a code not in the Credit Table", () => {
    expect(reasonOf(repealedCreditsOffered(read, infoWith([["202", 500]])))).toContain(
      "corporations only",
    );
    expect(reasonOf(repealedCreditsOffered(read, infoWith([["176", 500]])))).toContain(
      "not a repealed credit",
    );
  });

  it("is a gap above $5,000,000 of tax, on Form 540NR, and with more than five credits", () => {
    const rich = reader({ [LINE_35]: 5_000_001 });
    expect(reasonOf(repealedCreditsOffered(rich, infoWith([["196", 500]])))).toContain("5,000,000");
    expect(
      repealedCreditsOffered(reader({ [LINE_35]: 5_000_000 }), infoWith([["196", 500]])),
    ).toHaveLength(1);
    const nonresident = infoWith([["196", 500]], ["form-540nr", "form-3540"]);
    expect(reasonOf(repealedCreditsOffered(read, nonresident))).toContain("Form 540NR");
    const six = infoWith(["240", "241", "203", "189", "190", "196"].map((code) => [code, 100]));
    expect(reasonOf(repealedCreditsOffered(read, six))).toContain("more than five");
  });

  it("is a gap for an orphan drug carryover next to a passive orphan drug credit", () => {
    const both = infoWith([["185", 500]], undefined, { passiveOrphanDrugCredit: true });
    expect(reasonOf(repealedCreditsOffered(read, both))).toContain("code 185");
  });

  it("keeps a section with no FTB 3540 credit free of another section's gap", () => {
    const rich = reader({ [LINE_35]: 6_000_000 });
    expect(repealedCreditsOffered(rich, infoWith([["196", 500]]), "A2")).toEqual([]);
  });
});
