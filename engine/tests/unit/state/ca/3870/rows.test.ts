/*
 * FTB 3870 line 1 rows (rows.ts) with a stand-in for the other forms' lines:
 * the limit's edge, FTB 3507's figure, the credit forms the engine cannot
 * split, the stated credits, their order and the gaps.
 */

import { describe, expect, it } from "vitest";
import type { Form3507FilingInfo } from "../../../../../src/state/ca/3507/filingInfo.js";
import type {
  Form3870FilingInfo,
  StatedElectedCredit,
} from "../../../../../src/state/ca/3870/filingInfo.js";
import { electedCreditRows, FORM_540_TAX } from "../../../../../src/state/ca/3870/rows.js";

type Info = Form3870FilingInfo & Form3507FilingInfo;

const PRISON_6C = "form-3507.0.line.6c_credit_elected_refundable";
const AG_7C = "form-3547.0.line.7c_credit_elected_refundable";
const TTA_1D = "form-3809.0.line.1d_credit_elected_refundable";

const filed = (formIds: string[]) =>
  Object.fromEntries(formIds.map((formId) => [formId, { decisionKey: "", value: true }]));

function infoOf(formIds: string[], stated: StatedElectedCredit[] = []): Info {
  return { mustFile: filed(["form-540", ...formIds]), statedElectedCredits: stated } as Info;
}

const reader = (values: Record<string, unknown>) => (fieldId: string) => values[fieldId];

let next = 0;
const stated = (creditCode: string, amount: number, assigned = false): StatedElectedCredit => ({
  factKey: `ca_refundable_credit_election.c${(next += 1)}`,
  creditCode,
  amount,
  assigned,
});

const reasonOf = (value: unknown) => (value as { reason?: string }).reason ?? "";
const isGap = (value: unknown) => (value as { unsupported?: boolean })?.unsupported === true;

describe("FTB 3870 rows at or under the limit", () => {
  it("has no row at $5,000,000 of tax, whatever FTB 3507 figured", () => {
    const rows = electedCreditRows(
      reader({ [FORM_540_TAX]: 5_000_000, [PRISON_6C]: 0 }),
      infoOf(["form-3507"]),
    );
    expect(rows).toEqual([]);
  });

  it("a stated amount above 0 under the limit is a gap; a stated 0 is not", () => {
    const read = reader({ [FORM_540_TAX]: 4_000_000 });
    const gap = electedCreditRows(read, infoOf([], [stated("233", 10_000)]));
    expect(isGap(gap)).toBe(true);
    expect(reasonOf(gap)).toContain("$5,000,000 or less");
    expect(electedCreditRows(read, infoOf([], [stated("233", 0)]))).toEqual([]);
  });

  it("waits for Form 540 line 35", () => {
    expect(electedCreditRows(reader({}), infoOf(["form-3507"]))).toBeUndefined();
  });
});

describe("FTB 3870 rows above the limit", () => {
  const TAX = { [FORM_540_TAX]: 14_740_135 };

  it("takes FTB 3507 line 6c as row a", () => {
    const rows = electedCreditRows(
      reader({ ...TAX, [PRISON_6C]: 1_340_135 }),
      infoOf(["form-3507"]),
    );
    expect(rows).toEqual([
      { code: "162", name: "Prison Inmate Labor", amount: 1_340_135, assigned: false },
    ]);
  });

  it("FTB 3507 line 6c of 0 gives no row", () => {
    const rows = electedCreditRows(reader({ ...TAX, [PRISON_6C]: 0 }), infoOf(["form-3507"]));
    expect(rows).toEqual([]);
  });

  it("FTB 3507 line 6c waiting makes the rows wait", () => {
    const info = { ...infoOf(["form-3507", "schedule-p"]) } as Info;
    expect(electedCreditRows(reader(TAX), info)).toBeUndefined();
  });

  it("a stated amount equal to FTB 3507's figure is one row; another amount is a gap", () => {
    const read = reader({ ...TAX, [PRISON_6C]: 1_340_135 });
    const same = electedCreditRows(read, infoOf(["form-3507"], [stated("162", 1_340_135)]));
    expect(same).toEqual([
      { code: "162", name: "Prison Inmate Labor", amount: 1_340_135, assigned: false },
    ]);
    const other = electedCreditRows(read, infoOf(["form-3507"], [stated("162", 900_000)]));
    expect(reasonOf(other)).toContain("another amount for the same code");
  });

  it("a credit form the engine cannot split is a gap without a stated amount", () => {
    const rows = electedCreditRows(reader(TAX), infoOf(["form-3547"]));
    expect(isGap(rows)).toBe(true);
    expect(reasonOf(rows)).toContain("FTB 3547");
    expect(reasonOf(rows)).toContain("code 204");
  });

  it("the stated amount fills that credit form's row", () => {
    const rows = electedCreditRows(reader(TAX), infoOf(["form-3547"], [stated("204", 75_000.4)]));
    expect(rows).toEqual([
      {
        code: "204",
        name: "Donated Agricultural Products Transportation",
        amount: 75_000,
        assigned: false,
      },
    ]);
  });

  it("a stated 0 says the limit disallowed none of a blank line's credit", () => {
    const rows = electedCreditRows(reader(TAX), infoOf(["form-3809"], [stated("210", 0)]));
    expect(rows).toEqual([]);
    const blank = electedCreditRows(reader({ ...TAX, [TTA_1D]: undefined }), infoOf(["form-3809"]));
    expect(isGap(blank)).toBe(true);
  });

  it("a credit form's figure of 0 needs no stated amount", () => {
    expect(electedCreditRows(reader({ ...TAX, [AG_7C]: 0 }), infoOf(["form-3547"]))).toEqual([]);
  });

  it("FTB 3541 holds five codes: a stated credit of any of them fills it", () => {
    const gap = electedCreditRows(reader(TAX), infoOf(["form-3541"]));
    expect(reasonOf(gap)).toContain("223 or 237 or 239 or 245 or 248");
    const rows = electedCreditRows(reader(TAX), infoOf(["form-3541"], [stated("248", 600_000)]));
    expect(rows).toEqual([
      {
        code: "248",
        name: "Program 4.0 California Motion Picture and Television Production",
        amount: 600_000,
        assigned: false,
      },
    ]);
  });

  it("lists own credits by code, then the assigned ones, and adds a code's credits", () => {
    const rows = electedCreditRows(
      reader({ ...TAX, [PRISON_6C]: 1_340_135 }),
      infoOf(
        ["form-3507"],
        [
          stated("233", 250_000, true),
          stated("233", 400_000),
          stated("183", 100_000),
          stated("183", 50_000),
        ],
      ),
    );
    expect(rows).toEqual([
      { code: "162", name: "Prison Inmate Labor", amount: 1_340_135, assigned: false },
      { code: "183", name: "Research", amount: 150_000, assigned: false },
      { code: "233", name: "California Competes Tax", amount: 400_000, assigned: false },
      { code: "233", name: "California Competes Tax", amount: 250_000, assigned: true },
    ]);
  });
});

describe("FTB 3870 rows: gaps and waits", () => {
  const TAX = { [FORM_540_TAX]: 9_000_000 };

  it("is a gap without Form 540", () => {
    const info = { mustFile: filed(["form-540nr"]), statedElectedCredits: [] } as unknown as Info;
    expect(reasonOf(electedCreditRows(reader(TAX), info))).toContain("only with Form 540");
  });

  it("a code the limit does not apply to cannot be elected", () => {
    for (const code of ["172", "242", "188", "187", "232", "999"]) {
      const rows = electedCreditRows(reader(TAX), infoOf([], [stated(code, 1_000)]));
      expect(reasonOf(rows)).toContain(`Credit code ${code} is not a business credit`);
    }
  });

  it("more than ten rows is a gap; ten is not", () => {
    const codes = ["160", "161", "171", "174", "175", "178", "179", "180", "181", "182", "184"];
    const ten = electedCreditRows(
      reader(TAX),
      infoOf(
        [],
        codes.slice(0, 10).map((code) => stated(code, 1_000)),
      ),
    );
    expect(Array.isArray(ten) && ten.length).toBe(10);
    const eleven = electedCreditRows(
      reader(TAX),
      infoOf(
        [],
        codes.map((code) => stated(code, 1_000)),
      ),
    );
    expect(reasonOf(eleven)).toContain("More than ten credits");
  });

  it("waits while a stated credit has no code or no amount", () => {
    const partial: StatedElectedCredit = {
      factKey: "ca_refundable_credit_election.x",
      assigned: false,
    };
    expect(electedCreditRows(reader(TAX), infoOf([], [partial]))).toBeUndefined();
  });

  it("is a gap on an amended Form 540 (Schedule X filing) (3870-F1)", () => {
    const rows = electedCreditRows(
      reader({ ...TAX, [PRISON_6C]: 1_340_135 }),
      infoOf(["form-3507", "schedule-x"]),
    );
    expect(isGap(rows)).toBe(true);
    expect(reasonOf(rows)).toContain("amended");
  });

  it("rejects total elected credits above Form 540 line 35 minus $5,000,000 (3870-F2)", () => {
    const ceilingTax = { [FORM_540_TAX]: 5_100_000 };
    const atCeiling = electedCreditRows(reader(ceilingTax), infoOf([], [stated("183", 100_000)]));
    expect(atCeiling).toEqual([
      { code: "183", name: "Research", amount: 100_000, assigned: false },
    ]);

    const overSingle = electedCreditRows(reader(ceilingTax), infoOf([], [stated("183", 100_001)]));
    expect(isGap(overSingle)).toBe(true);
    expect(reasonOf(overSingle)).toContain("5,000,000");

    const overSum = electedCreditRows(
      reader(ceilingTax),
      infoOf([], [stated("183", 60_000), stated("233", 40_001)]),
    );
    expect(isGap(overSum)).toBe(true);
    expect(reasonOf(overSum)).toContain("5,000,000");
  });
});
