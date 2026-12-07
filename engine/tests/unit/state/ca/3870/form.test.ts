/*
 * FTB 3870 on a whole return: who files, what it asks, the yoeli election,
 * the stated credits, and "no facts, nothing changes". The synthetic yoeli
 * scenario is the base; katerine has a prison inmate labor credit under the
 * limit.
 */

import { describe, expect, it } from "vitest";
import {
  CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY,
  CA_FILING_STATUS_KEY,
  SPOUSE_KEYS,
  makeCaRefundableCreditElectionFactKey,
  type CaRefundableCreditElectionFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { katerineScenario } from "../../../../scenarios/synthetic/katerine/index.js";
import { yoeliScenario as base } from "../../../../scenarios/synthetic/yoeli/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const withoutElection = (facts: TaxFactRow[]) =>
  facts.filter((fact) => fact.key !== CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY);
const election = (elects: boolean) =>
  row("other", CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY, elects);
const statedCredit = (slug: string, value: Partial<CaRefundableCreditElectionFactValue>) =>
  row("state_local_tax", makeCaRefundableCreditElectionFactKey(slug), value);

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3870-test", taxYear: base.taxYear },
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
  const line = (id: string) => value("form-3870", `0.line.${id}`);
  const missing = result.forms.get("form-3870")?.missingInputs ?? [];
  return { result, files, field, value, line, missing };
}

const allValues = (run: ReturnType<typeof evaluate>) => {
  const values = new Map<string, unknown>();
  for (const [formId, form] of run.result.forms) {
    if (!form.mustFile.ok || !form.mustFile.value || formId === "form-3870") continue;
    for (const each of form.fields) values.set(each.fieldId, JSON.stringify(each.result));
  }
  return values;
};

describe("FTB 3870 yoeli", () => {
  it("lists FTB 3507 line 6c on row a and figures lines 2 and 3", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-3870")).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.value("form-540", "line.35_total_tax_after_credits")).toBe(14_740_135);
    expect(run.value("form-3507", "0.line.6c_credit_elected_refundable")).toBe(1_340_135);
    expect(run.line("1a_credit_name_col_a")).toBe("Prison Inmate Labor");
    expect(run.line("1a_credit_code_col_b")).toBe("162");
    expect(run.line("1a_refundable_credit_amount_col_c")).toBe(1_340_135);
    expect(run.line("1b_credit_name_col_a")).toBeUndefined();
    expect(run.line("2_election_refundable_credit_amount")).toBe(1_340_135);
    expect(run.line("3_annual_refundable_credit_amount")).toBe(268_027);
    expect(run.value("form-3870", "0.header.id_number_type")).toBe("ssn_or_itin");
    expect(run.value("form-3870", "0.header.name_on_return")).toBe("Yoeli Marrowdene");
    expect(run.value("form-3870", "0.header.sos_file_number")).toBeUndefined();
  });

  it("no line of the 2025 Form 540 changes with the election", () => {
    const elects = evaluate(base.facts);
    const declines = evaluate([...withoutElection(base.facts), election(false)]);
    expect(declines.files("form-3870")).toBe(false);
    expect(declines.value("form-3507", "0.line.7_disallowed_credit_carryover")).toBe(1_340_135);
    for (const id of [
      "line.35_total_tax_after_credits",
      "line.48_tax_after_credits",
      "line.64_total_tax",
    ]) {
      expect(elects.value("form-540", id)).toEqual(declines.value("form-540", id));
    }
  });
});

describe("FTB 3870 who files", () => {
  it("does not file without the election, and asks nothing", () => {
    const run = evaluate(withoutElection(base.facts));
    expect(run.files("form-3870")).toBe(false);
    expect(run.missing).toEqual([]);
  });

  it("does not file when the decision says no", () => {
    const no = [
      ...base.decisions,
      decisionRow({
        userId: base.userId,
        taxYear: base.taxYear,
        key: "decisions.scope.must_file_3870",
        decision: false,
        rationale: "t",
      }),
    ];
    expect(evaluate(base.facts, no).files("form-3870")).toBe(false);
  });

  it("drops off the return when the limit disallows nothing (katerine)", () => {
    const run = evaluateScenario({
      filing: { id: "katerine-3870", taxYear: katerineScenario.taxYear },
      facts: [...katerineScenario.facts, election(true)],
      decisions: katerineScenario.decisions,
      authEmail: null,
    });
    const form = run.forms.get("form-3870");
    expect(form?.mustFile.ok && form.mustFile.value).toBe(false);
  });

  it("a stated credit with no election files and asks for the election", () => {
    const credit = statedCredit("competes", { creditCode: "233", amount: 400_000 });
    const run = evaluate([...withoutElection(base.facts), credit]);
    expect(run.files("form-3870")).toBe(true);
    expect(run.missing).toEqual([CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY]);
  });

  it("asks for a stated credit that has no amount, and the lines wait", () => {
    const partial = statedCredit("partial", { creditCode: "233" });
    const run = evaluate([...base.facts, partial]);
    expect(run.missing).toEqual([partial.key]);
    expect(run.line("2_election_refundable_credit_amount")).toBeUndefined();
  });
});

describe("FTB 3870 stated credits on yoeli", () => {
  it("adds a California Competes credit and an assigned film credit after row a", () => {
    const facts = [
      ...base.facts,
      statedCredit("competes", { creditCode: "233", amount: 400_000 }),
      statedCredit("film", { creditCode: "248", amount: 250_000, assignedOnFtb3544: true }),
    ];
    const run = evaluate(facts);
    expect([
      run.line("1b_credit_code_col_b"),
      run.line("1b_refundable_credit_amount_col_c"),
    ]).toEqual(["233", 400_000]);
    expect(run.line("1c_credit_name_col_a")).toBe(
      "Program 4.0 California Motion Picture and Television Production (assigned)",
    );
    expect(run.line("2_election_refundable_credit_amount")).toBe(1_990_135);
    expect(run.line("3_annual_refundable_credit_amount")).toBe(398_027);
  });

  it("a code the limit does not apply to keeps the form on the return with a gap", () => {
    const run = evaluate([...base.facts, statedCredit("lihc", { creditCode: "172", amount: 1 })]);
    expect(run.files("form-3870")).toBe(true);
    const total = run.field("form-3870", "0.line.2_election_refundable_credit_amount");
    expect((total as { unsupported?: boolean }).unsupported).toBe(true);
  });
});

describe("FTB 3870 no facts, nothing changes", () => {
  it("katerine, with no FTB 3870 fact, files no FTB 3870 and asks nothing for it", () => {
    const run = evaluateScenario({
      filing: { id: "katerine-plain", taxYear: katerineScenario.taxYear },
      facts: katerineScenario.facts,
      decisions: katerineScenario.decisions,
      authEmail: null,
    });
    const form = run.forms.get("form-3870");
    expect(form?.mustFile.ok ? form.mustFile.value : undefined).toBe(false);
    expect(form?.missingInputs ?? []).toEqual([]);
  });

  it("the election changes only FTB 3507's split and FTB 3870 on yoeli", () => {
    const elects = allValues(evaluate(base.facts));
    const declines = allValues(evaluate([...withoutElection(base.facts), election(false)]));
    const changed = [...elects.keys()].filter((key) => elects.get(key) !== declines.get(key));
    expect(changed.sort()).toEqual([
      "form-3507.0.line.6c_credit_elected_refundable",
      "form-3507.0.line.7_disallowed_credit_carryover",
    ]);
  });
});

describe("FTB 3870 law audit fixes", () => {
  const isGap = (result: unknown) =>
    (result as { ok?: boolean; unsupported?: boolean } | undefined)?.unsupported === true;
  const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

  it("3870-F1: amended Form 540 (Schedule X filing) is a named gap on FTB 3870 lines 1-3", () => {
    const amendedDecisions = [
      ...base.decisions,
      decisionRow({
        userId: base.userId,
        taxYear: base.taxYear,
        key: "decisions.scope.must_file_schedule_x",
        decision: true,
        rationale: "t",
      }),
    ];
    const run = evaluate(base.facts, amendedDecisions);
    expect(run.files("schedule-x")).toBe(true);
    expect(run.files("form-3870")).toBe(true);
    const colC = run.field("form-3870", "0.line.1a_refundable_credit_amount_col_c");
    const line2 = run.field("form-3870", "0.line.2_election_refundable_credit_amount");
    const line3 = run.field("form-3870", "0.line.3_annual_refundable_credit_amount");
    expect(isGap(colC)).toBe(true);
    expect(isGap(line2)).toBe(true);
    expect(isGap(line3)).toBe(true);
    expect(reasonOf(line2)).toContain("amended");
  });

  it("3870-F2: stated credits pushing line 2 past Form 540 line 35 minus $5,000,000 are a gap", () => {
    // yoeli Form 540 line 35 is 14,740,135 -> ceiling is 9,740,135; FTB 3507 uses 1,340,135.
    const atCeiling = evaluate([
      ...base.facts,
      statedCredit("competes", { creditCode: "233", amount: 8_400_000 }),
    ]);
    expect(atCeiling.line("2_election_refundable_credit_amount")).toBe(9_740_135);

    const overCeiling = evaluate([
      ...base.facts,
      statedCredit("competes", { creditCode: "233", amount: 8_400_001 }),
    ]);
    const line2 = overCeiling.field("form-3870", "0.line.2_election_refundable_credit_amount");
    const line3 = overCeiling.field("form-3870", "0.line.3_annual_refundable_credit_amount");
    expect(isGap(line2)).toBe(true);
    expect(isGap(line3)).toBe(true);
    expect(reasonOf(line2)).toContain("5,000,000");
  });

  it("3870-F3: header name_on_return follows California filing status when federal and CA differ", () => {
    const spouseFacts = [
      row("identity", SPOUSE_KEYS.firstName, "Morgan"),
      row("identity", SPOUSE_KEYS.lastName, "Marrowdene"),
    ];
    // Federal single, California married/RDP filing jointly -> both names.
    const rdpJoint = evaluate([
      ...base.facts,
      ...spouseFacts,
      row("other", CA_FILING_STATUS_KEY, "married_filing_jointly"),
    ]);
    expect(rdpJoint.value("form-3870", "0.header.name_on_return")).toBe(
      "Yoeli Marrowdene & Morgan Marrowdene",
    );
    expect(isGap(rdpJoint.field("form-3870", "0.line.2_election_refundable_credit_amount"))).toBe(
      true,
    );

    // Federal married filing jointly, California married filing separately -> taxpayer only.
    const caSeparate = evaluate(
      [
        ...base.facts,
        ...spouseFacts,
        row("other", CA_FILING_STATUS_KEY, "married_filing_separately"),
      ],
      [
        ...base.decisions.filter((each) => each.decisionKey !== "decisions.scope.filing_status"),
        decisionRow({
          userId: base.userId,
          taxYear: base.taxYear,
          key: "decisions.scope.filing_status",
          decision: "married_filing_jointly",
          rationale: "t",
        }),
      ],
    );
    expect(caSeparate.value("form-3870", "0.header.name_on_return")).toBe("Yoeli Marrowdene");
  });
});
