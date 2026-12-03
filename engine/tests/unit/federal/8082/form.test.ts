/*
 * Form 8082 on a whole return: who files, the copies, the K-1 a notice reads,
 * the gaps, the stop on a K-1 reported differently, and that a return with
 * no notice is unchanged. The synthetic urien scenario is the base.
 */

import { beforeEach, describe, expect, it } from "vitest";
import { evaluateForm, type EvaluateFormSharedState } from "../../../../src/engine.js";
import {
  isInconsistentTreatmentFactKey,
  makeInconsistentTreatmentFactKey,
  type InconsistentTreatmentFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { k1EntitiesWithRoute } from "../../../../src/federal/passThrough/receipts.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { catalog } from "../../../../src/registry.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { urienScenario as base } from "../../../scenarios/synthetic/urien/index.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report. */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const JOINERY = makeInconsistentTreatmentFactKey("stedding-joinery");
const ESTATE = makeInconsistentTreatmentFactKey("estate-of-marta-halvard");
const otherFacts = base.facts.filter((fact) => !isInconsistentTreatmentFactKey(fact.key));
const joinery = base.facts.find((fact) => fact.key === JOINERY)!;
const joineryValue = joinery.value as InconsistentTreatmentFactValue;

/* The base facts with one notice replaced (or added). */
function withNotice(key: string, value: InconsistentTreatmentFactValue): TaxFactRow[] {
  const row = { ...joinery, id: `f-${key}`, key, value };
  const found = base.facts.some((fact) => fact.key === key);
  return found ? base.facts.map((fact) => (fact.key === key ? row : fact)) : [...base.facts, row];
}

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8082-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string, formId = "form-8082") =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = "form-8082") => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  return { result, files, field, value, pending: pendingInputs(result).pendingFacts };
}

/* Copy `index` of Form 8082, from a settled run. */
function copy(run: ReturnType<typeof evaluate>, index: number) {
  const ctx = run.result.ctx;
  const shared: EvaluateFormSharedState = {
    fieldResults: new Map(),
    formMustFiles: new Map(),
    settling: true,
  };
  for (const [formId, other] of run.result.forms) {
    shared.formMustFiles.set(formId, other.mustFile);
    if (formId === "form-8082") continue;
    for (const each of other.fields) shared.fieldResults.set(each.fieldId, each.result);
  }
  const info = ctx.filingInfo && { ...ctx.filingInfo, form8082CopyIndex: index };
  const evaluated = evaluateForm("form-8082", { ...ctx, filingInfo: info }, catalog, shared);
  return (id: string) => {
    const result = evaluated.fields.find((each) => each.fieldId === `form-8082.${id}`)?.result;
    // A settling pass reports a blank line as blocked; a gap keeps its result.
    if (result === undefined || result.ok) return result?.value;
    return "unsupported" in result && result.unsupported ? result : undefined;
  };
}

const UNSUPPORTED = { ok: false, unsupported: true };
const COL = (line: number, column: string) => `0.line.${line}_${column}`;

describe("Form 8082 who files (who-must-file::b01, ::b02)", () => {
  it("files for a notice; a return with none files no form", () => {
    expect(evaluate(base.facts).files("form-8082")).toBe(true);
    expect(evaluate(otherFacts).files("form-8082")).toBe(false);
  });

  it("an explicit decision false wins over a notice", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_8082", false));
    expect(run.files("form-8082")).toBe(false);
  });

  it("an explicit decision true with no notice makes the content lines a gap", () => {
    const run = evaluate(otherFacts, withDecision("decisions.scope.must_file_8082", true));
    expect(run.files("form-8082")).toBe(true);
    expect(run.field("0.line.1a_notice_inconsistent_treatment")).toMatchObject(UNSUPPORTED);
    expect(run.field(COL(8, "amount_you_report_col_d"))).toMatchObject(UNSUPPORTED);
    expect(run.value("0.header.taxpayer_name")).toBe("Urien Halvard");
  });

  it("the scenario's complete notices wait for nothing", () => {
    expect(evaluate(base.facts).pending).toEqual([]);
  });

  it("an entity that filed no return has no service center: line 5 is blank", () => {
    const run = evaluate(base.facts);
    expect(run.value("0.line.5_irs_center_entity_filed")).toBeUndefined();
    expect(run.value("1.part3.explanations")).toMatch(
      /^Lines 8 through 11: S corporation return not filed\./,
    );
  });

  it("a notice missing an answer is listed until it is answered", () => {
    const facts = withNotice(JOINERY, { ...joineryValue, entityTaxYearEnd: "12/31/2025" });
    const run = evaluate(facts);
    expect(run.pending).toContain(JOINERY);
    expect(run.value("0.line.6_entity_tax_year_end_month")).toBeUndefined();
  });

  it("a received schedule needs line 5 and each item's explanation", () => {
    const received: InconsistentTreatmentFactValue = {
      ...joineryValue,
      k1Status: "received",
      irsCenter: undefined,
      items: [{ description: "Box 1", k1Box: { box: "1" }, amountWrong: true, amountReported: 1 }],
    };
    expect(evaluate(withNotice(JOINERY, received)).pending).toContain(JOINERY);
  });

  it("a notice that names a K-1 not recorded waits on that K-1", () => {
    const facts = withNotice(JOINERY, { ...joineryValue, k1Key: "k1.s_corporation.not-yet" });
    const run = evaluate(facts);
    expect(run.pending).toContain("k1.s_corporation.not-yet");
    expect(run.value(COL(8, "amount_you_report_col_d"))).toBeUndefined();
  });
});

describe("Form 8082 copies", () => {
  it("the second copy is the estate's notice: Part I and Part III only", () => {
    const second = copy(evaluate(base.facts), 1);
    expect(second("0.line.2b_estate")).toBe(true);
    expect(second("0.line.2a_s_corporation")).toBe(false);
    expect(second("0.line.3_pass_through_entity_ein")).toBe("000018082");
    expect(second("0.line.5_irs_center_entity_filed")).toBe("Kansas City, MO 64999");
    expect(
      ["begin_month", "begin_day", "begin_year", "end_month", "end_day", "end_year"].map((box) =>
        second(`0.line.6_entity_tax_year_${box}`),
      ),
    ).toEqual(["07", "01", "2024", "06", "30", "2025"]);
    expect(second(COL(8, "item_description_col_a"))).toBeUndefined();
    expect(second("1.part3.explanations")).toMatch(/^Schedule K-1 \(Form 1041\), item E/);
  });

  it("a fifth item goes on another copy for the same entity, at line 8", () => {
    const fifth = { description: "Box 16 code D, distributions (estimated)", k1Box: { box: "1" } };
    const facts = withNotice(JOINERY, { ...joineryValue, items: [...joineryValue.items, fifth] });
    const run = evaluate(facts);
    expect(run.result.ctx.filingInfo?.form8082Copies?.length).toBe(3);
    const second = copy(run, 1);
    expect(second("0.line.2a_s_corporation")).toBe(true);
    expect(second(COL(8, "item_description_col_a"))).toContain("Box 16 code D");
    expect(second(COL(9, "item_description_col_a"))).toBeUndefined();
    expect(second("1.part3.explanations")).toBe("Line 8: S corporation return not filed.");
  });
});

describe("Form 8082 on a schedule that arrived: the K-1 stops on the return", () => {
  const received: InconsistentTreatmentFactValue = {
    ...joineryValue,
    k1Status: "received",
    irsCenter: "Ogden, UT 84201",
    items: [
      {
        description: "Box 1, ordinary business income",
        k1Box: { box: "1" },
        amountWrong: true,
        amountReported: 20000,
        explanation: "The corporation left out a December invoice.",
      },
      {
        description: "Box 4, interest income",
        k1Box: { box: "4" },
        treatmentWrong: true,
        explanation: "Tax-exempt municipal bond interest.",
      },
    ],
  };
  const run = evaluate(withNotice(JOINERY, received));

  it("column (c) reads the K-1, (d) is the owner's, (e) the difference", () => {
    expect(run.value(COL(8, "amount_as_shown_col_c"))).toBe(18400);
    expect(run.value(COL(8, "amount_you_report_col_d"))).toBe(20000);
    expect(run.value(COL(8, "amount_of_change_col_e"))).toBe(1600);
    expect(run.value(COL(8, "inconsistency_amount_col_b"))).toBe(true);
    expect(run.value(COL(8, "inconsistency_treatment_col_b"))).toBe(false);
    expect(run.pending).toEqual([]);
  });

  it("line 5 prints the service center where the entity filed", () => {
    expect(run.value("0.line.5_irs_center_entity_filed")).toBe("Ogden, UT 84201");
  });

  it("a treatment-only line leaves columns (d) and (e) blank (::b03)", () => {
    expect(run.value(COL(9, "amount_as_shown_col_c"))).toBe(610);
    expect(run.value(COL(9, "amount_you_report_col_d"))).toBeUndefined();
    expect(run.value(COL(9, "amount_of_change_col_e"))).toBeUndefined();
    expect(run.value(COL(9, "inconsistency_treatment_col_b"))).toBe(true);
  });

  it("the return does not use the K-1 as printed: its lines are gaps that name Form 8082", () => {
    for (const [id, formId] of [
      ["1.line.28_row_a_col_k_nonpassive_income", "schedule-e"],
      ["1.line.41_total_income_or_loss", "schedule-e"],
      ["line.2b", "form-1040"],
    ]) {
      const result = run.field(id, formId);
      expect(result).toMatchObject(UNSUPPORTED);
      expect(result && !result.ok && result.reason).toContain("Form 8082");
    }
    // AGI reads those gaps, so it holds no amount: the return cannot look finished.
    expect(run.field("line.11a", "form-1040")?.ok).toBe(false);
  });

  it("a received schedule with only a Part III explanation changes nothing on the return", () => {
    const note: InconsistentTreatmentFactValue = {
      ...received,
      items: [],
      otherExplanations: ["Item G shows 40%; the stock ledger shows 45%."],
    };
    const noted = evaluate(withNotice(JOINERY, note));
    expect(noted.value("line.11a", "form-1040")).toBe(118400);
  });
});

describe("8082-F1: a received K-1's amount reported differently reaches the return", () => {
  const amountOnly = (items: InconsistentTreatmentFactValue["items"]) => ({
    ...joineryValue,
    k1Status: "received" as const,
    irsCenter: "Ogden, UT 84201",
    items,
  });
  const box1 = {
    description: "Box 1, ordinary business income",
    k1Box: { box: "1" },
    amountWrong: true,
    amountReported: 20000,
    explanation: "The corporation left out a December invoice.",
  };

  it("the return uses column (d) for the box, and Form 8082 column (c) still reads the K-1", () => {
    const run = evaluate(withNotice(JOINERY, amountOnly([box1])));
    expect(run.value(COL(8, "amount_as_shown_col_c"))).toBe(18400);
    expect(run.value(COL(8, "amount_you_report_col_d"))).toBe(20000);
    expect(run.value("1.line.28_row_a_col_k_nonpassive_income", "schedule-e")).toBe(20000);
    // 118,400 with the K-1 as printed, plus the 1,600 of column (e).
    expect(run.value("line.11a", "form-1040")).toBe(120000);
  });

  it("a K-1 credit read before the limits takes column (d): $10,000 printed, $6,000 reported", () => {
    const k1Key = joineryValue.k1Key!;
    const k1 = base.facts.find((fact) => fact.key === k1Key)!;
    const k1Value = k1.value as { boxes: unknown[] };
    const withCredit = {
      ...k1Value,
      boxes: [...k1Value.boxes, { box: "13", code: "J", amount: 10000 }],
    };
    const credit = {
      description: "Box 13 code J, work opportunity credit",
      k1Box: { box: "13", code: "J" },
      amountWrong: true,
      amountReported: 6000,
      explanation: "Two employees were not certified for the targeted group.",
    };
    const facts = withNotice(JOINERY, amountOnly([credit])).map((fact) =>
      fact.key === k1Key ? { ...fact, value: withCredit } : fact,
    );
    const inputs = makeResolverInputs({ facts, decisions: base.decisions });
    const received = k1EntitiesWithRoute(inputs, "form_3800");
    expect(received.map(({ item }) => item.amount)).toEqual([6000]);
    const run = evaluate(facts);
    expect(run.value(COL(8, "amount_as_shown_col_c"))).toBe(10000);
    expect(run.value(COL(8, "amount_of_change_col_e"))).toBe(-4000);
  });

  it("an item left out of the K-1 adds its box at column (d)", () => {
    const omitted = { ...box1, k1Box: { box: "4" }, amountWrong: undefined, omitted: true };
    const noInterest = withNotice(JOINERY, amountOnly([{ ...omitted, amountReported: 700 }]));
    const k1Key = joineryValue.k1Key!;
    const facts = noInterest.map((fact) => {
      if (fact.key !== k1Key) return fact;
      const value = fact.value as { boxes: Array<{ box: string }> };
      return { ...fact, value: { ...value, boxes: value.boxes.filter((row) => row.box !== "4") } };
    });
    const run = evaluate(facts);
    expect(run.value(COL(8, "amount_as_shown_col_c"))).toBe(0);
    // 118,400 less the 610 of box 4 the K-1 now leaves out, plus the 700 reported.
    expect(run.value("line.11a", "form-1040")).toBe(118490);
  });
});

describe("Form 8082 without a K-1 fact, and who may not file", () => {
  const remic: InconsistentTreatmentFactValue = {
    entityType: "remic",
    k1Status: "received",
    entityEin: "00-0038082",
    entityNameAndAddress: "Two Rivers Mortgage REMIC Trust 2019-1\nNew York, NY 10005",
    irsCenter: "Ogden, UT 84201",
    entityTaxYearBegin: "2025-01-01",
    entityTaxYearEnd: "2025-12-31",
    items: [
      {
        description: "Schedule Q, line 1a, taxable income",
        amountWrong: true,
        amountShown: 1500,
        amountReported: 1200,
        explanation: "The REMIC counted a payment received in 2026.",
      },
    ],
  };

  it("a REMIC notice prints Part I and column (c); column (d) is a gap", () => {
    const run = evaluate(withNotice(makeInconsistentTreatmentFactKey("remic"), remic));
    const third = copy(run, 2);
    expect(third("0.line.2d_remic")).toBe(true);
    expect(third("0.line.3_pass_through_entity_ein")).toBe("000038082");
    expect(third(COL(8, "amount_as_shown_col_c"))).toBe(1500);
    expect(third(COL(8, "amount_you_report_col_d"))).toMatchObject(UNSUPPORTED);
    expect(third(COL(8, "amount_of_change_col_e"))).toMatchObject(UNSUPPORTED);
  });

  it("8082-F2: a REMIC that elected out of BBA makes the content lines a gap (who-may-not-file::b03)", () => {
    const electedOut = { ...remic, electedOutOfBba: true, singleResidualHolder: false };
    const run = evaluate(withNotice(makeInconsistentTreatmentFactKey("remic"), electedOut));
    const third = copy(run, 2);
    expect(third("0.line.2d_remic")).toMatchObject(UNSUPPORTED);
    expect(third(COL(8, "amount_as_shown_col_c"))).toMatchObject(UNSUPPORTED);
    expect(run.pending).toEqual([]);
  });

  it("8082-F5: a REMIC asks whether it had one residual interest holder; yes is a gap (::b03)", () => {
    const key = makeInconsistentTreatmentFactKey("remic");
    expect(evaluate(withNotice(key, remic)).pending).toContain(key);
    const single = evaluate(withNotice(key, { ...remic, singleResidualHolder: true }));
    expect(copy(single, 2)("0.line.2d_remic")).toMatchObject(UNSUPPORTED);
    expect(single.pending).toEqual([]);
    const several = evaluate(withNotice(key, { ...remic, singleResidualHolder: false }));
    expect(copy(several, 2)("0.line.2d_remic")).toBe(true);
  });

  const partnership: InconsistentTreatmentFactValue = {
    ...remic,
    entityType: "bba_partnership",
    entityEin: "00-0048082",
    entityNameAndAddress: "Caemlyn Timber Partners LP\nPortland, OR 97201",
    items: [
      {
        description: "Line 20, code Z, section 199A information",
        treatmentWrong: true,
        amountShown: 4200,
        explanation: "The partnership's rental is a trade or business.",
      },
    ],
  };
  const FUND = makeInconsistentTreatmentFactKey("caemlyn-timber");

  it("8082-F4: a BBA partnership asks about a notice of administrative proceeding; yes is a gap (::b02)", () => {
    expect(evaluate(withNotice(FUND, partnership)).pending).toContain(FUND);
    const noticed = { ...partnership, noticeOfAdministrativeProceeding: true };
    const run = evaluate(withNotice(FUND, noticed));
    expect(copy(run, 2)("0.line.2e_bba_partnership")).toMatchObject(UNSUPPORTED);
    expect(copy(run, 2)(COL(8, "inconsistency_treatment_col_b"))).toMatchObject(UNSUPPORTED);
    expect(run.pending).toEqual([]);
    const none = evaluate(
      withNotice(FUND, { ...noticed, noticeOfAdministrativeProceeding: false }),
    );
    expect(copy(none, 2)("0.line.2e_bba_partnership")).toBe(true);
  });

  it("8082-F6: a Form 8986 from an audit of the entity and year asks whether the notice reports its items", () => {
    const audit = {
      ...joinery,
      id: "f-form_8986.caemlyn-audit",
      key: "form_8986.caemlyn-audit",
      value: {
        submitter: "audited_partnership",
        returnType: "1065",
        partnershipName: "Caemlyn Timber Partners LP",
        partnershipTin: "00-0048082",
        reviewYearEnded: "2025-12-31",
        dateFurnished: "2026-03-01",
        adjustments: [
          { lineNumber: "20", lineTitle: "Other information", code: "Z", netAdjustment: 0 },
        ],
      },
    };
    const answered = { ...partnership, noticeOfAdministrativeProceeding: false };
    const facts = [...withNotice(FUND, answered), audit];
    expect(evaluate(facts).pending).toContain(FUND);
    const bound = [...withNotice(FUND, { ...answered, reportsAuditedItem: true }), audit];
    const run = evaluate(bound);
    expect(copy(run, 2)(COL(8, "inconsistency_treatment_col_b"))).toMatchObject(UNSUPPORTED);
    // An AAR's Form 8986 binds nothing: the notice asks nothing more.
    const aar = { ...audit, value: { ...audit.value, submitter: "aar_partnership" } };
    expect(evaluate([...withNotice(FUND, answered), aar]).pending).not.toContain(FUND);
  });

  it("8082-F3: a trust notice with no K-1 asks which schedule did not arrive", () => {
    const trust: InconsistentTreatmentFactValue = {
      ...remic,
      entityType: "trust",
      k1Status: "not_received",
      items: [],
      otherExplanations: ["The trustee has not sent the 2025 statement."],
    };
    const key = makeInconsistentTreatmentFactKey("trust");
    expect(evaluate(withNotice(key, trust)).pending).toContain(key);
    const stated = { ...trust, documentsNotReceived: ["foreign_trust_statement" as const] };
    const run = evaluate(withNotice(key, stated));
    expect(run.pending).toEqual([]);
    expect(copy(run, 2)("1.part3.explanations")).toMatch(/^Foreign trust statement not received\./);
  });

  it("a partnership that elected out of BBA makes the content lines a gap (who-may-not-file::b01)", () => {
    const electedOut = { ...remic, entityType: "bba_partnership" as const, electedOutOfBba: true };
    const run = evaluate(withNotice(makeInconsistentTreatmentFactKey("fund"), electedOut));
    const third = copy(run, 2);
    expect(third("0.line.2e_bba_partnership")).toMatchObject(UNSUPPORTED);
    expect(third("0.header.taxpayer_name")).toBe("Urien Halvard");
  });
});

describe("Form 8082 no notice, nothing changes", () => {
  it("every other form's lines are the same with and without the notices", () => {
    const withNotices = evaluate(base.facts).result;
    const without = evaluate(otherFacts).result;
    for (const formId of ["form-1040", "schedule-1", "schedule-b", "schedule-e"]) {
      const before = without.forms.get(formId)!.fields.map((each) => each.result);
      const after = withNotices.forms.get(formId)!.fields.map((each) => each.result);
      expect(after).toEqual(before);
    }
  });
});
