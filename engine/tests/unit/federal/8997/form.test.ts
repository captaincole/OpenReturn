/*
 * Form 8997 on a whole return: who files, the answer Part IV waits for, the
 * Schedule D question and the Schedule D lines that wait for the Form 8949
 * code Z and Y rows, and "no facts, nothing changes". The synthetic larelle
 * scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeForm8949BoxDecisionKey,
  makeQofInvestmentFactKey,
  makeTradeFactKey,
  qofYearEndGainKeyOf,
  type QofInvestmentFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { larelleScenario as base } from "../../../scenarios/synthetic/larelle/index.js";

const isQof = (fact: TaxFactRow) => fact.key.startsWith("qof_investment.");
const otherFacts = base.facts.filter((fact) => !isQof(fact));
const template = base.facts.find(isQof)!;

const qof = (slug: string, value: Partial<QofInvestmentFactValue> = {}): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeQofInvestmentFactKey(slug),
  value: {
    qofEin: "00-0000001",
    dateAcquired: "2021-03-01",
    description: "100 shares",
    deferredGain: { longTerm: 10000 },
    heldAtYearEnd: true,
    ...value,
  },
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const MUST_FILE = "decisions.scope.must_file_8997";

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8997-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, field, value, missing };
}

const UNSUPPORTED = { ok: false, unsupported: true };
/* A Schedule D column (g) with no sale in its boxes and no QOF row of its term is blank. */
const BLANK = { ok: false, reason: expect.stringContaining("binding returned undefined") };
const YES = "0.header.qof_disposal_yes";
const NO = "0.header.qof_disposal_no";

describe("Form 8997 who files", () => {
  it("files for an investment fact", () => {
    const run = evaluate([...otherFacts, qof("one")]);
    expect(run.files("form-8997")).toBe(true);
    expect(run.value("form-8997", "0.part1.row1_long_term_deferred_gain")).toBe(10000);
    expect(run.value("form-8997", "0.part2.foreign_eligible_taxpayer_no")).toBe(true);
    // The SSN is stored bare; the widget's formatter prints the dashes.
    expect(run.value("form-8997", "0.header.tin")).toBe("400008997");
  });

  it("does not file with no fact and no decision", () => {
    const run = evaluate(otherFacts);
    expect(run.files("form-8997")).toBe(false);
  });

  it("the explicit decision wins over a fact", () => {
    const run = evaluate(
      [...otherFacts, qof("one")],
      [...base.decisions, decision(MUST_FILE, false)],
    );
    expect(run.files("form-8997")).toBe(false);
    expect(run.value("form-8997", "0.part2.foreign_eligible_taxpayer_no")).toBeUndefined();
  });

  it("files by decision with no fact: every row is a gap", () => {
    const run = evaluate(otherFacts, [...base.decisions, decision(MUST_FILE, true)]);
    expect(run.files("form-8997")).toBe(true);
    expect(run.field("form-8997", "0.part1.2_total_deferred_gain_col_f")).toMatchObject(
      UNSUPPORTED,
    );
  });
});

describe("Form 8997 Part IV waits for the year-end amount", () => {
  it("lists the answer when an event changed a held investment", () => {
    const yearEndKey = qofYearEndGainKeyOf(makeQofInvestmentFactKey("salt-flat"));
    const run = evaluate(base.facts.filter((fact) => fact.key !== yearEndKey));
    expect(run.missing("form-8997")).toEqual([yearEndKey]);
    expect(run.value("form-8997", "1.part4.row1_long_term_deferred_gain")).toBeUndefined();
    expect(run.value("form-8997", "1.part4.2_total_deferred_gain_col_f")).toBeUndefined();
  });

  it("asks for nothing in the scenario as recorded", () => {
    expect(evaluate(base.facts).missing("form-8997")).toEqual([]);
  });
});

/* A box F sale of a QOF interest with no Form 1099-B, as the taxpayer states it. */
const BOX_F_SALE = {
  tradeId: "qof-sale",
  description: "Sale of 40% interest, 00-0000001",
  dateAcquired: "03/01/2021",
  dateSold: "09/01/2025",
  proceeds: 100000,
  costBasis: 60000,
};

const boxFSale = (): TaxFactRow => ({
  ...template,
  id: "f-qof-sale",
  category: "investment_income",
  key: makeTradeFactKey("own-records", BOX_F_SALE.tradeId),
  value: BOX_F_SALE,
});

const boxFDecision = decision(makeForm8949BoxDecisionKey(BOX_F_SALE.tradeId), "partII.boxF");

describe("Schedule D and Form 8949 with Form 8997", () => {
  it("lines 3 and 10, column (g), carry the code Z and Y rows; Form 8949 names the rows it does not print", () => {
    const run = evaluate(base.facts);
    // $23,750 deferred and $23,750 included long-term; $14,000 and $14,000 short-term.
    expect(run.value("schedule-d", "0.line.10_adjustments")).toBe(0);
    expect(run.value("schedule-d", "0.line.10_gain_loss")).toBe(0);
    expect(run.value("schedule-d", "0.line.3_adjustments")).toBe(0);
    expect(run.value("schedule-d", "0.line.3_gain_loss")).toBe(0);
    expect(run.value("schedule-d", "0.line.8b_gain_loss")).toBe(50000);
    const total = run.field("form-8949", "1.part2.totals_adjustment_amount");
    expect(total).toMatchObject(UNSUPPORTED);
    expect((total as { reason: string }).reason).toContain(
      "$23,750 of gain deferred into a QOF (code Z), $23,750 of deferred gain now included (code Y)",
    );
  });

  /*
   * irs-8949-inst-2025::sec::how-to-report-gain-previously-deferred-in-a::b01: the
   * code Y row goes in box F with the sale, and Schedule D line 10 totals box F.
   */
  it("a box F trade keeps its gain on line 10, and the inclusion adds to it", () => {
    const run = evaluate(
      [
        ...otherFacts,
        boxFSale(),
        qof("sold", {
          deferredGain: { longTerm: 30000 },
          events: [
            {
              date: "2025-09-01",
              description: "Sale of 40% interest",
              includedGain: { longTerm: 30000 },
              disposition: { form1099BReceived: false },
            },
          ],
          heldAtYearEnd: false,
        }),
      ],
      [...base.decisions, boxFDecision],
    );
    expect(run.value("schedule-d", "0.line.10_adjustments")).toBe(30000);
    expect(run.value("schedule-d", "0.line.10_gain_loss")).toBe(70000);
    expect(run.value("schedule-d", "0.line.15_net_long_term_gain_loss")).toBe(120000);
    expect(run.value("schedule-d", "1.line.16_combined_gain_loss")).toBe(140000);
    expect(run.value("form-1040", "line.7a")).toBe(140000);
  });

  it("only a long-term deferral changes line 10 and not line 3", () => {
    const run = evaluate([...otherFacts, qof("new", { dateAcquired: "2025-04-01" })]);
    expect(run.value("schedule-d", "0.line.10_gain_loss")).toBe(-10000);
    expect(run.value("schedule-d", "0.line.15_net_long_term_gain_loss")).toBe(40000);
    // No short-term QOF row and no adjusted sale in box C or I: line 3 is blank.
    expect(run.field("schedule-d", "0.line.3_adjustments")).not.toMatchObject(UNSUPPORTED);
    expect(run.value("schedule-d", "0.line.3_adjustments")).toBeUndefined();
    expect(run.field("schedule-d", "0.line.3_gain_loss")?.ok).toBe(false);
  });

  it("an investment of a 2024 gain made in 2025 removes no 2025 gain", () => {
    const run = evaluate([
      ...otherFacts,
      qof("late", { dateAcquired: "2025-02-15", gainYear: 2024 }),
    ]);
    expect(run.value("form-8997", "0.part1.row1_long_term_deferred_gain")).toBe(10000);
    expect(run.value("schedule-d", "0.line.10_adjustments")).toBeUndefined();
    expect(run.value("schedule-d", "0.line.15_net_long_term_gain_loss")).toBe(50000);
  });

  /*
   * irs-4797-inst-2025::sec::deferral-of-gain-invested-in-a-qualified::b02: the
   * section 1231 deferral is a Form 4797 line 2 row; its code O and Z rows on
   * Form 8949 cancel (how-to-report-eligible-gains-from-section-1231::b01).
   */
  it("a section 1231 deferral leaves line 10 alone and holds line 11", () => {
    const run = evaluate([
      ...otherFacts,
      qof("rental", { dateAcquired: "2025-04-01", specialGainCode: "B" }),
    ]);
    expect(run.value("schedule-d", "0.line.10_adjustments")).toBeUndefined();
    const line11 = run.field("schedule-d", "0.line.11_long_term_gain_other_forms");
    expect(line11).toMatchObject(UNSUPPORTED);
    expect((line11 as { reason: string }).reason).toContain("Form 4797 line 2");
    expect(run.value("schedule-d", "0.line.8b_gain_loss")).toBe(50000);
  });

  it("a holding with no deferral or inclusion this year leaves both lines as they were", () => {
    const run = evaluate([...otherFacts, qof("old")]);
    expect(run.value("schedule-d", "0.line.10_adjustments")).toBeUndefined();
    expect(run.field("schedule-d", "0.line.10_gain_loss")?.ok).toBe(false);
    expect(run.field("schedule-d", "0.line.10_gain_loss")).not.toMatchObject(UNSUPPORTED);
    expect(run.value("schedule-d", NO)).toBe(true);
  });

  it("an inclusion with no trade makes Schedule D file", () => {
    const run = evaluate(
      [
        ...otherFacts.filter((fact) => fact.category !== "investment_income"),
        qof("paid", {
          events: [
            {
              date: "2025-06-01",
              description: "Distribution of $5,000",
              includedGain: { longTerm: 5000 },
            },
          ],
        }),
      ],
      base.decisions.filter((each) => each.decisionKey !== "decisions.scope.has_reportable_sales"),
    );
    expect(run.files("schedule-d")).toBe(true);
    expect(run.value("schedule-d", "0.line.10_gain_loss")).toBe(5000);
    expect(run.value("form-1040", "line.7a")).toBe(5000);
  });

  it("the QOF question: Yes for a disposition, No for none", () => {
    const run = evaluate(base.facts);
    expect([run.value("schedule-d", YES), run.value("schedule-d", NO)]).toEqual([true, undefined]);
  });

  it("a fact the form cannot print holds every line of the form and both Schedule D lines", () => {
    const run = evaluate([...otherFacts, qof("bad", { dateAcquired: "2026-02-01" })]);
    expect(run.field("form-8997", "0.part1.row1_qof_ein")).toMatchObject(UNSUPPORTED);
    expect(run.field("schedule-d", "0.line.3_gain_loss")).toMatchObject(UNSUPPORTED);
    expect(run.field("schedule-d", "0.line.10_gain_loss")).toMatchObject(UNSUPPORTED);
    expect(run.field("schedule-d", YES)).toMatchObject(UNSUPPORTED);
  });
});

/*
 * 8997-F1. A collectibles gain (code D) keeps its character when it is deferred
 * and when it is included: "The gain so included ... has the same attributes in
 * the taxable year of inclusion that the gain would have had if recognition of
 * the gain had not been deferred ... These attributes include those taken into
 * account by sections 1(h), 1222" (cfr-26-2025::sec::s1.1400z2(a)-1::c-1-i).
 * Its Form 8949 Part II rows are collectibles items, so line 1 of the 28% Rate
 * Gain Worksheet takes them (irs-1040sd-inst-2025::sec::line-18::b02).
 */
describe("Schedule D with a collectibles gain in a QOF (code D)", () => {
  /* A box F sale of gold coins, code C, as the taxpayer states it. */
  const coinSale = (): TaxFactRow => ({
    ...boxFSale(),
    value: { ...BOX_F_SALE, description: "Gold coins", adjustmentCode: "C" },
  });

  it("an inclusion of $100,000 is 28% rate gain: line 18, and line 20 is No", () => {
    const run = evaluate([
      ...otherFacts,
      qof("art", {
        specialGainCode: "D",
        deferredGain: { longTerm: 100000 },
        events: [
          {
            date: "2025-06-01",
            description: "Sale of 25% interest",
            includedGain: { longTerm: 100000 },
            disposition: { form1099BReceived: true },
          },
        ],
        heldAtYearEnd: false,
      }),
    ]);
    expect(run.value("schedule-d", "0.line.10_adjustments")).toBe(100000);
    expect(run.value("schedule-d", "1.line.18_rate_gain_worksheet_amount")).toBe(100000);
    expect(run.value("schedule-d", "1.line.20_use_qual_div_worksheet_no")).toBe(true);
    expect(run.value("schedule-d", "1.line.20_use_qual_div_worksheet_yes")).toBeUndefined();
  });

  it("a 2025 deferral of $10,000 takes its amount off a $40,000 collectibles sale", () => {
    const run = evaluate(
      [
        ...otherFacts,
        coinSale(),
        qof("coins", {
          dateAcquired: "2025-10-01",
          specialGainCode: "D",
          deferredGain: { longTerm: 10000 },
        }),
      ],
      [...base.decisions, boxFDecision],
    );
    expect(run.value("schedule-d", "1.line.18_rate_gain_worksheet_amount")).toBe(30000);
  });
});

describe("no Form 8997 facts, nothing changes", () => {
  it("the QOF question waits for the must-file decision and lines 3 and 10 are not held", () => {
    const run = evaluate(otherFacts);
    expect(run.field("schedule-d", YES)).toMatchObject(BLANK);
    expect(run.field("schedule-d", NO)).toMatchObject(BLANK);
    expect(run.missing("schedule-d")).toContain(MUST_FILE);
    expect(run.value("schedule-d", "0.line.8b_gain_loss")).toBe(50000);
    expect(run.field("schedule-d", "0.line.10_gain_loss")).not.toMatchObject(UNSUPPORTED);
    // No sale has an adjustment: the column (g) total is 0 (printed blank).
    expect(run.value("form-8949", "1.part2.totals_adjustment_amount")).toBe(0);
  });

  it("the decision that the form does not file answers No", () => {
    const run = evaluate(otherFacts, [...base.decisions, decision(MUST_FILE, false)]);
    expect([run.value("schedule-d", YES), run.value("schedule-d", NO)]).toEqual([undefined, true]);
  });
});
