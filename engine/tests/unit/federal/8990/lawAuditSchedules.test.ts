/*
 * Law audit of Form 8990 (docs/law-audit/forms/8990.md), the findings about
 * Schedules A and B and the partnership amounts in Part I. Each case starts
 * from the synthetic colinda scenario (colindaCase.ts): Juniper allocates
 * excess business interest expense, Mesquite excess taxable income and
 * excess business interest income, Pecos is an S corporation.
 */

import { describe, expect, it } from "vitest";
import type { PartnershipK1FactValue } from "../../../../src/facts/index.js";
import { makeK1HoldingFactKey } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { JUNIPER_K1_KEY, MESQUITE_K1_KEY } from "../../../scenarios/synthetic/colinda/facts.js";
import { baseAnswers, evaluate, LINE, withAnswers, withoutAnswers } from "./colindaCase.js";

const ROW2_H = "2.line.43_partnership_row2_excess_expense_treated_paid_col_h";
const TOTAL_H = "2.line.44_partnership_total_excess_expense_treated_paid_col_h";

/* Mesquite's K-1 with box 20 code AE (or another code) printed STMT (no amount). */
const mesquiteStatement =
  (code = "AE") =>
  (fact: TaxFactRow): TaxFactRow => {
    if (fact.key !== MESQUITE_K1_KEY) return fact;
    const k1 = fact.value as PartnershipK1FactValue;
    const boxes = k1.boxes.map((box) =>
      box.box === "20" && box.code === code ? { box: "20", code } : box,
    );
    return { ...fact, value: { ...k1, boxes } };
  };
const mesquiteCarried = [
  ...(baseAnswers.partnershipCarryforwards ?? []),
  { k1Key: MESQUITE_K1_KEY, amount: 20_000 },
];

describe("8990-F19: a section 163(j) box printed STMT", () => {
  it("a small business partner's line 30 and column (h) are a gap, not $15,000", () => {
    const { gap } = evaluate([
      ...withoutAnswers.map(mesquiteStatement()),
      withAnswers({
        averageAnnualGrossReceipts: 20_000_000,
        priorYearCarryforward: undefined,
        partnershipCarryforwards: mesquiteCarried,
      }),
    ]);
    expect(gap("form-8990", LINE[30])).toContain("STMT");
    expect(gap("form-8990", ROW2_H)).toContain("STMT");
    expect(gap("form-8990", TOTAL_H)).toContain("STMT");
    expect(gap("schedule-e", "1.line.28_row_b_col_k_nonpassive_income")).toBeDefined();
  });

  it("a partner subject to the limit: lines 3 and 5 are a gap too", () => {
    const { gap, value } = evaluate([
      ...withoutAnswers.map(mesquiteStatement()),
      withAnswers({ partnershipCarryforwards: mesquiteCarried }),
    ]);
    for (const line of [LINE[3], LINE[5]]) expect(gap("form-8990", line), line).toContain("STMT");
    expect(value("form-8990", LINE[24])).toBe(15_000 + 10_000);
  });

  it("excess business interest income printed STMT: lines 24, 25 and 27 are a gap", () => {
    const { gap } = evaluate([...withoutAnswers.map(mesquiteStatement("AF")), withAnswers({})]);
    for (const line of [LINE[24], LINE[25], LINE[27]])
      expect(gap("form-8990", line), line).toContain("STMT");
  });
});

const ROW1_I = "2.line.43_partnership_row1_excess_expense_carryforward_col_i";
const ROW2_I = "2.line.43_partnership_row2_excess_expense_carryforward_col_i";

/* A small business partner: average receipts of $20 million, no carryforward of its own. */
const smallPartner = (answers: Partial<typeof baseAnswers> = {}) =>
  withAnswers({
    averageAnnualGrossReceipts: 20_000_000,
    priorYearCarryforward: undefined,
    ...answers,
  });

/* Mesquite's K-1 with no section 163(j) box this year. */
const mesquiteExempt = (fact: TaxFactRow): TaxFactRow => {
  if (fact.key !== MESQUITE_K1_KEY) return fact;
  const k1 = fact.value as PartnershipK1FactValue;
  return { ...fact, value: { ...k1, boxes: k1.boxes.filter((box) => box.box !== "20") } };
};

describe("8990-F7: last year's excess business interest expense of a partnership now exempt", () => {
  const carried = (partnershipExempt?: boolean) => [
    ...(baseAnswers.partnershipCarryforwards ?? []),
    { k1Key: MESQUITE_K1_KEY, amount: 50_000, partnershipExempt },
  ];

  // part-i::b03: column (h) adds "the amount of excess business interest expense carryover on line 43(d) if the partnership became an exempt entity".
  it("is treated as paid this year: column (h) and line 30", () => {
    const { value } = evaluate([
      ...withoutAnswers.map(mesquiteExempt),
      smallPartner({ partnershipCarryforwards: carried(true) }),
    ]);
    expect(value("form-8990", ROW2_H)).toBe(50_000);
    expect(value("form-8990", ROW2_I)).toBe(0);
    expect(value("form-8990", LINE[30])).toBe(50_000);
  });

  it("asks whether the partnership is exempt when its K-1 has no section 163(j) amount", () => {
    const { value, missing } = evaluate([
      ...withoutAnswers.map(mesquiteExempt),
      smallPartner({ partnershipCarryforwards: carried() }),
    ]);
    expect(missing("form-8990")).toContain("business_interest.limit");
    expect(value("form-8990", ROW2_H)).toBeUndefined();
    expect(value("form-8990", LINE[30])).toBeUndefined();
  });
});

describe("8990-F32: a partnership interest disposed of in full", () => {
  // part-i::b03 and cfr-26-2025::sec::s1.163(j)-6::h-3-p2: nothing carries past the disposition.
  it("carries no excess business interest expense to next year (column (i) is 0)", () => {
    const disposed = (fact: TaxFactRow): TaxFactRow =>
      fact.key === makeK1HoldingFactKey("juniper-haulage")
        ? {
            ...fact,
            value: { ...(fact.value as object), disposedOfEntirely: true, gainOnDisposition: 0 },
          }
        : fact;
    const { value } = evaluate([...withoutAnswers.map(disposed), smallPartner()]);
    expect(value("form-8990", ROW1_I)).toBe(0);
  });
});

describe("8990-F30: excess business interest expense above the partner's basis", () => {
  // cfr-26-2025::sec::s1.163(j)-6::h-1: excess business interest expense is subject to section 704(d).
  const lowBasis = (fact: TaxFactRow): TaxFactRow => {
    if (fact.key === makeK1HoldingFactKey("juniper-haulage"))
      return { ...fact, value: { ...(fact.value as object), partnershipBasisAtStart: 0 } };
    if (fact.key !== JUNIPER_K1_KEY) return fact;
    const k1 = fact.value as PartnershipK1FactValue;
    const boxes = [
      { box: "1", amount: 10_000 },
      { box: "13", code: "K", amount: 50_000 },
    ];
    return { ...fact, value: { ...k1, boxes } };
  };

  const ROW1_C = "2.line.43_partnership_row1_current_excess_interest_expense_col_c";
  const ROW1_D = "2.line.43_partnership_row1_prior_excess_interest_carryforward_col_d";
  const STATEMENT = "form-8990.negative-section-163j-expense";

  // part-i::b01, ::b02: column (c) leaves out the part section 704(d) suspends, with a statement.
  it("column (c) takes only the part the basis covers, and the form asks for the statement", () => {
    const { value, result } = evaluate([...withoutAnswers.map(lowBasis), smallPartner()]);
    expect(value("form-8990", ROW1_C)).toBe(10_000);
    expect(value("form-8990", ROW1_I)).toBe(70_000);
    const statement = result.attachments.find((each) => each.attachmentId === STATEMENT);
    expect(statement?.about).toBe("Juniper Haulage Partners LP");
    expect(statement?.documentId).toBeUndefined();
  });

  // cfr-26-2025::sec::s1.163(j)-6::h-1-p2: carried negative expense shares line 15n; part-i::b02 adds what basis frees to column (d).
  it("column (d) adds the carried negative section 163(j) expense the basis now covers", () => {
    const carried = (fact: TaxFactRow): TaxFactRow =>
      fact.key === makeK1HoldingFactKey("juniper-haulage")
        ? {
            ...fact,
            value: { ...(fact.value as object), section163j: { negativeExpenseCarriedIn: 20_000 } },
          }
        : fact;
    const { value } = evaluate([...withoutAnswers.map(carried), smallPartner()]);
    expect(value("form-8990", ROW1_C)).toBe(90_000);
    expect(value("form-8990", ROW1_D)).toBe(80_000);
  });

  it("a basis that covers it leaves the K-1's amount", () => {
    const { value } = evaluate([...withoutAnswers, smallPartner()]);
    expect(
      value("form-8990", "2.line.43_partnership_row1_current_excess_interest_expense_col_c"),
    ).toBe(90_000);
  });
});
