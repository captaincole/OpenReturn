/*
 * Form 5074 Part II's shares with a plain accessor: the return's lines are
 * given, so each rule is checked on its own. No published example has
 * numbers; the cases are limit tests and the bera scenario's own amounts.
 */

import { describe, expect, it } from "vitest";
import type { TerritorySourceAmounts } from "../../../../src/facts/index.js";
import type { Form5074Column } from "../../../../src/federal/5074/filingInfo.js";
import {
  hasSelfEmploymentLines,
  partIIILines,
  partILines,
} from "../../../../src/federal/5074/lines.js";
import {
  archerMsaShare,
  iraShare,
  line29Amount,
  partOfReturnLine,
  selfEmploymentShare,
  type Form5074Info,
} from "../../../../src/federal/5074/partII.js";

const UNSUPPORTED = { ok: false, unsupported: true };

const column = (amounts: TerritorySourceAmounts): Form5074Column => ({
  amounts,
  partI: partILines(amounts),
  partIII: partIIILines(amounts),
  waitsForSelfEmploymentIncome:
    hasSelfEmploymentLines(amounts) && amounts.selfEmploymentIncome === undefined,
});

const info = (
  guam: TerritorySourceAmounts | undefined,
  cnmi: TerritorySourceAmounts | undefined,
  extra: Partial<Form5074Info> = {},
): Form5074Info => ({
  form5074: {
    guam: guam && column(guam),
    cnmi: cnmi && column(cnmi),
    checksAgi: true,
  },
  ...extra,
});

/* The bera return's lines. */
const RETURN = {
  "schedule-se.0.line.3": 26000,
  "schedule-se.0.line.6": 24011,
  "schedule-1.0.line.2a": 4800,
  "schedule-1.1.line.15": 1837,
  "schedule-1.1.line.16": 3000,
  "schedule-1.1.line.17": 2400,
  "schedule-1.1.line.18": 35,
  "schedule-1.1.line.20": 4000,
};
const GUAM = { wages: 16000, alimonyReceived: 4800, earlyWithdrawalPenalty: 35 };
const CNMI = { business: { amount: 10400 }, selfEmploymentIncome: 10400 };
const BERA = info(GUAM, CNMI, { iraWages: 37000, iraContributions: 4000 });

describe("Form 5074 lines 21 to 23 (lines-21-through-23::b01)", () => {
  it("the deduction times the territory's share of self-employment income", () => {
    expect(selfEmploymentShare("schedule-1.1.line.15")(RETURN, BERA, "cnmi")).toBe(735);
    expect(selfEmploymentShare("schedule-1.1.line.16")(RETURN, BERA, "cnmi")).toBe(1200);
    expect(selfEmploymentShare("schedule-1.1.line.17")(RETURN, BERA, "cnmi")).toBe(960);
  });

  it("is blank for a territory with no self-employment income", () => {
    expect(selfEmploymentShare("schedule-1.1.line.15")(RETURN, BERA, "guam")).toBeUndefined();
  });

  it("is blank when the return has no such deduction", () => {
    const noHealth = { ...RETURN, "schedule-1.1.line.17": undefined };
    expect(selfEmploymentShare("schedule-1.1.line.17")(noHealth, BERA, "cnmi")).toBeUndefined();
  });

  it("all self-employment income from the territory takes the whole deduction", () => {
    const all = info(undefined, { business: { amount: 26000 }, selfEmploymentIncome: 26000 });
    expect(selfEmploymentShare("schedule-1.1.line.15")(RETURN, all, "cnmi")).toBe(1837);
  });

  it("both columns together cannot be more than Schedule SE line 3", () => {
    const both = info({ selfEmploymentIncome: 16000 }, CNMI);
    expect(selfEmploymentShare("schedule-1.1.line.15")(RETURN, both, "cnmi")).toMatchObject(
      UNSUPPORTED,
    );
  });

  it("is a gap with a deduction and no Schedule SE line 3", () => {
    const noSe = { ...RETURN, "schedule-se.0.line.3": undefined };
    expect(selfEmploymentShare("schedule-1.1.line.16")(noSe, BERA, "cnmi")).toMatchObject(
      UNSUPPORTED,
    );
  });

  it("waits while the self-employment income is missing", () => {
    const waits = info(undefined, { business: { amount: 10400 } });
    expect(selfEmploymentShare("schedule-1.1.line.15")(RETURN, waits, "cnmi")).toBeUndefined();
    expect(line29Amount(RETURN, waits, "cnmi")).toBeUndefined();
  });
});

describe("Form 5074 line 25 (line-25::b01)", () => {
  it("the IRA deduction times the territory's share of compensation", () => {
    /*
     * Worksheet line 10: 37,000 + 4,800 + (24,011 − 1,837 − 3,000) = 60,974.
     * Guam: 16,000 + 4,800 = 20,800; 4,000 × 20,800 / 60,974 = 1,364.52.
     */
    expect(iraShare(RETURN, BERA, "guam")).toBe(1365);
    // CNMI: 19,174 × 0.4 = 7,669.6; 4,000 × 7,669.6 / 60,974 = 503.14.
    expect(iraShare(RETURN, BERA, "cnmi")).toBe(503);
  });

  it("is blank with no IRA deduction", () => {
    const none = { ...RETURN, "schedule-1.1.line.20": undefined };
    expect(iraShare(none, info(GUAM, CNMI, { iraWages: 37000 }), "guam")).toBeUndefined();
  });

  it("is a gap when there are contributions and line 20 has no amount the engine figures", () => {
    const gap = { ...RETURN, "schedule-1.1.line.20": undefined };
    expect(iraShare(gap, BERA, "guam")).toMatchObject(UNSUPPORTED);
  });

  it("is a gap on a joint return when only the spouse has IRA contributions and line 20 is blank", () => {
    const gap = { ...RETURN, "schedule-1.1.line.20": undefined };
    const spouseOnly: Form5074Info = {
      ...info(GUAM, CNMI, { iraWages: 37000, filingStatus: "married_filing_jointly" }),
      form5074: {
        guam: column(GUAM),
        cnmi: column(CNMI),
        checksAgi: true,
        hasSpouseIraContributions: true,
      },
    };
    expect(iraShare(gap, spouseOnly, "guam")).toMatchObject(UNSUPPORTED);
  });

  it("compensation from the territories cannot be more than the worksheet's line 10", () => {
    const tooMuch = info({ wages: 61000 }, undefined, { iraWages: 37000, iraContributions: 4000 });
    expect(iraShare(RETURN, tooMuch, "guam")).toMatchObject(UNSUPPORTED);
  });
});

describe("Form 5074 stated parts and line 29 (line-29::b01)", () => {
  const line24 = partOfReturnLine(
    (column) => column.amounts.earlyWithdrawalPenalty,
    "schedule-1.1.line.18",
  );

  it("a stated part up to its Schedule 1 line stands", () => {
    expect(line24(RETURN, BERA, "guam")).toBe(35);
    expect(line24(RETURN, BERA, "cnmi")).toBeUndefined();
  });

  it("both columns together cannot be more than the Schedule 1 line", () => {
    const both = info(GUAM, { ...CNMI, earlyWithdrawalPenalty: 10 });
    expect(line24(RETURN, both, "cnmi")).toMatchObject(UNSUPPORTED);
  });

  /*
   * The return's line keeps the cents while adding and rounds only the total
   * (irs-1040-inst-2025::sec::rounding-off-to-whole::b01): 640.50 + 210.50 =
   * 851, while the columns round on their own to 641 and 211.
   */
  describe("two parts that round up", () => {
    const line2 = partOfReturnLine((column) => column.partI.line2, "form-1040.line.2b");
    const interest = info({ interest: 640.5 }, { interest: 210.5 });

    it("stand when they add to $1 more than the rounded line", () => {
      const all = { "form-1040.line.2b": 851 };
      expect(line2(all, interest, "guam")).toBe(641);
      expect(line2(all, interest, "cnmi")).toBe(211);
    });

    it("are still a gap at $2 more than the line", () => {
      const less = { "form-1040.line.2b": 850 };
      expect(line2(less, interest, "guam")).toMatchObject(UNSUPPORTED);
    });

    it("one column alone has no allowance", () => {
      const one = info({ interest: 852 }, undefined);
      expect(line2({ "form-1040.line.2b": 851 }, one, "guam")).toMatchObject(UNSUPPORTED);
    });
  });

  it("line 29 adds lines 17 to 26 and the other deductions", () => {
    expect(line29Amount(RETURN, BERA, "guam")).toBe(35 + 1365);
    expect(line29Amount(RETURN, BERA, "cnmi")).toBe(735 + 1200 + 960 + 503);
    const other = info(
      { ...GUAM, otherAdjustments: [{ description: "Jury duty pay", amount: 120 }] },
      CNMI,
      { iraWages: 37000, iraContributions: 4000 },
    );
    const withOther = { ...RETURN, "schedule-1.1.line.25": 120 };
    expect(line29Amount(withOther, other, "guam")).toBe(35 + 1365 + 120);
  });

  it("line 29 takes the Archer MSA part only when Form 8853 files", () => {
    const msa = info(GUAM, CNMI, {
      iraWages: 37000,
      iraContributions: 4000,
      mustFile: {
        "form-8853": {
          decisionKey: "decisions.scope.must_file_8853",
          value: true,
          derivation: undefined,
        },
      },
    });
    const withMsa = { ...RETURN, "schedule-1.1.line.23": 1000 };
    // 1,000 × 20,800 / 60,974 = 341.13.
    expect(line29Amount(withMsa, msa, "guam")).toBe(35 + 1365 + 341);
    expect(line29Amount(RETURN, msa, "guam")).toMatchObject(UNSUPPORTED);
  });

  it("line 29 is a gap for a positive Archer MSA deduction on a joint return, and ignores zero", () => {
    const jointMsa = info(GUAM, CNMI, {
      filingStatus: "married_filing_jointly",
      iraWages: 37000,
      iraContributions: 4000,
      mustFile: {
        "form-8853": {
          decisionKey: "decisions.scope.must_file_8853",
          value: true,
          derivation: undefined,
        },
      },
    });
    const withMsa = { ...RETURN, "schedule-1.1.line.23": 1000 };
    expect(archerMsaShare(withMsa, jointMsa, "guam")).toMatchObject(UNSUPPORTED);
    expect(line29Amount(withMsa, jointMsa, "guam")).toMatchObject(UNSUPPORTED);
    const zeroMsa = { ...RETURN, "schedule-1.1.line.23": 0 };
    expect(archerMsaShare(zeroMsa, jointMsa, "guam")).toBeUndefined();
    expect(line29Amount(zeroMsa, jointMsa, "guam")).toBe(35 + 1365);
  });
});
