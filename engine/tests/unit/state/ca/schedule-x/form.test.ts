/*
 * Schedule X on a whole return: who files, the corrected-return lines it
 * reads (Form 540, Form 540 2EZ), what is asked, the gaps, and that Form 540
 * does not change. The synthetic zaida scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_AMENDED_RETURN_KEY,
  CA_AMENDED_RETURN_REASONS,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_FILING_STATUS_KEY,
  CA_RENTERS_CREDIT_KEY,
  SPOUSE_KEYS,
  makeW2FactKey,
  type CaAmendedReturnFactValue,
  type W2FactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { zaidaScenario as base } from "../../../../scenarios/synthetic/zaida/index.js";

const W2_KEY = makeW2FactKey("delta-river-library");
const factOf = (key: string) => base.facts.find((fact) => fact.key === key)!;
const original = factOf(CA_AMENDED_RETURN_KEY).value as CaAmendedReturnFactValue;
const w2 = factOf(W2_KEY).value as W2FactValue;

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

/* The base facts with some values replaced (by key) and some dropped. */
function factsWith(replace: Record<string, unknown> = {}, drop: string[] = []): TaxFactRow[] {
  return base.facts
    .filter((fact) => !drop.includes(fact.key))
    .map((fact) => (fact.key in replace ? { ...fact, value: replace[fact.key] } : fact));
}

function evaluate(facts: TaxFactRow[] = base.facts, extra: AIDecisionRow[] = []) {
  const result = evaluateScenario({
    filing: { id: "schedule-x-test", taxYear: base.taxYear },
    facts,
    decisions: [
      ...base.decisions.filter(
        (each) => !extra.some((one) => one.decisionKey === each.decisionKey),
      ),
      ...extra,
    ],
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
  const gap = (formId: string, id: string) =>
    (field(formId, id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  const pending = () => {
    const { pendingDecisions, pendingFacts } = pendingInputs(result);
    return [...pendingDecisions, ...pendingFacts];
  };
  const form540 = () =>
    Object.fromEntries(
      (result.forms.get("form-540")?.fields ?? []).map((each) => [each.fieldId, each.result]),
    );
  return { files, value, gap, pending, form540 };
}

const lineX = (run: ReturnType<typeof evaluate>, id: string) => run.value("schedule-x", id);
const xGap = (run: ReturnType<typeof evaluate>, id: string) => run.gap("schedule-x", id);
const withOriginal = (change: Partial<CaAmendedReturnFactValue>) =>
  factsWith({ [CA_AMENDED_RETURN_KEY]: { ...original, ...change } });
const NO_X = decision("decisions.scope.must_file_schedule_x", false);

describe("Schedule X who files", () => {
  it("files by the decision", () => {
    expect(evaluate().files("schedule-x")).toBe(true);
  });

  it("does not file without the decision, even with the original-return fact", () => {
    const decisions = base.decisions.filter(
      (each) => each.decisionKey !== "decisions.scope.must_file_schedule_x",
    );
    const result = evaluateScenario({
      filing: { id: "schedule-x-test", taxYear: base.taxYear },
      facts: base.facts,
      decisions,
      authEmail: null,
    });
    expect(result.forms.get("schedule-x")?.mustFile).toMatchObject({ ok: true, value: false });
  });

  it("an explicit decision false wins", () => {
    expect(evaluate(base.facts, [NO_X]).files("schedule-x")).toBe(false);
  });
});

/*
 * "Complete an amended Form 540 and check the box at the top of Form 540
 * indicating AMENDED return. Attach Schedule X"
 * (ca-540-inst-2025::sec::before-you-begin::b02): Schedule X checks the box.
 */
const AMENDED_BOX = "form-540.header.is_amended_return";

describe("with no Schedule X, Form 540 is unchanged but for the AMENDED box", () => {
  it("every other Form 540 result is the same with and without the schedule and its fact", () => {
    const { [AMENDED_BOX]: boxWithout, ...without } = evaluate(
      factsWith({}, [CA_AMENDED_RETURN_KEY]),
      [NO_X],
    ).form540();
    const { [AMENDED_BOX]: boxWith, ...withX } = evaluate().form540();
    expect(withX).toEqual(without);
    expect(boxWith).toMatchObject({ ok: true, value: true });
    expect(boxWithout).toMatchObject({ ok: false });
  });
});

describe("Schedule X asks for the original return", () => {
  it("asks for the fact, and Part I and Part II wait", () => {
    const run = evaluate(factsWith({}, [CA_AMENDED_RETURN_KEY]));
    expect(run.pending()).toContain(CA_AMENDED_RETURN_KEY);
    expect(lineX(run, "0.part1.4_refund_amended_return")).toBeUndefined();
    expect(lineX(run, "0.part2.1g_error_on_original_return")).toBeUndefined();
  });

  it("asks again with no reason checked or no explanation", () => {
    expect(evaluate(withOriginal({ reasons: [] })).pending()).toContain(CA_AMENDED_RETURN_KEY);
    expect(evaluate(withOriginal({ explanation: "  " })).pending()).toContain(
      CA_AMENDED_RETURN_KEY,
    );
  });

  it("asks nothing once the fact is complete", () => {
    expect(evaluate().pending()).not.toContain(CA_AMENDED_RETURN_KEY);
  });
});

describe("Schedule X Part I on Form 540", () => {
  it("line 4 is Form 540 line 115 and line 1 is blank (zaida)", () => {
    const run = evaluate();
    expect(lineX(run, "0.part1.4_refund_amended_return")).toBe(
      run.value("form-540", "line.115_refund_or_no_amount_due"),
    );
    expect(lineX(run, "0.part1.1_amount_owed_amended_return")).toBeUndefined();
    expect(lineX(run, "0.part1.11_refund")).toBe(600);
  });

  it("an amount owed on Form 540 line 111 goes on line 1 and line 7, with stated interest", () => {
    // Withholding of $2,000: the corrected return owes $535; nothing was paid before.
    const run = evaluate(
      factsWith({
        [W2_KEY]: { ...w2, box17: 2000 },
        [CA_AMENDED_RETURN_KEY]: {
          ...original,
          originalRefund: 0,
          originalAppliedToEstimatedTax: 0,
          paidAfterFiling: 0,
          interestIncluded: 12,
        },
      }),
    );
    expect(run.value("form-540", "line.111_amount_you_owe")).toBe(535);
    expect(lineX(run, "0.part1.1_amount_owed_amended_return")).toBe(535);
    expect(lineX(run, "0.part1.7_amount_you_owe")).toBe(535);
    expect(lineX(run, "0.part1.8b_interest")).toBe(12);
    expect(lineX(run, "0.part1.8c_total_penalties_interest")).toBe(12);
    expect(lineX(run, "0.part1.9_refund_subtotal")).toBeUndefined();
    expect(lineX(run, "0.part1.4_refund_amended_return")).toBeUndefined();
  });

  it("line 2 is the overpayment as the FTB lowered it, not as the original return claimed it", () => {
    // The FTB disallowed the $60 renter's credit before it paid: $465 refunded, $100 applied.
    const run = evaluate(withOriginal({ paidAfterFiling: 0, ftbOverpaymentReduction: 60 }));
    expect(lineX(run, "0.part1.2_overpaid_tax_original_return")).toBe(565);
    expect(lineX(run, "0.part1.9_refund_subtotal")).toBe(800);
    expect(lineX(run, "0.part1.11_refund")).toBe(600);
  });

  it("stated penalties are a gap (the attached statement), and line 8c with them", () => {
    const run = evaluate(
      factsWith({
        [W2_KEY]: { ...w2, box17: 2000 },
        [CA_AMENDED_RETURN_KEY]: {
          ...original,
          originalRefund: 0,
          originalAppliedToEstimatedTax: 0,
          penaltiesIncluded: 25,
          interestIncluded: 12,
        },
      }),
    );
    expect(xGap(run, "0.part1.8a_penalties")).toBe(true);
    expect(lineX(run, "0.part1.8b_interest")).toBe(12);
    expect(xGap(run, "0.part1.8c_total_penalties_interest")).toBe(true);
  });

  it("penalties or interest stated with a refund are a gap", () => {
    const run = evaluate(withOriginal({ interestIncluded: 12 }));
    expect(xGap(run, "0.part1.8b_interest")).toBe(true);
    expect(lineX(run, "0.part1.11_refund")).toBe(600);
  });

  it("no California return files: Part I is a gap", () => {
    const run = evaluate(base.facts, [decision("decisions.scope.must_file_ca_540", false)]);
    expect(xGap(run, "0.part1.3_add_lines_1_and_2")).toBe(true);
  });
});

describe("Schedule X on Form 540 2EZ", () => {
  // Form 540 2EZ asks two more answers: no one can claim her, and she paid no rent.
  const answer = (key: string, value: unknown): TaxFactRow => ({
    ...factOf(W2_KEY),
    id: `f-${key}`,
    category: "other",
    key,
    value,
  });
  const on2ez = (facts: TaxFactRow[]) =>
    evaluate(
      [
        ...facts,
        answer(CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, false),
        answer(CA_RENTERS_CREDIT_KEY, { paidRentHalfYear: false }),
      ],
      [decision("decisions.scope.must_file_540_2ez", true)],
    );

  it("line 4 is Form 540 2EZ line 36", () => {
    const run = on2ez(base.facts);
    const refund = run.value("form-540-2ez", "3.line.36_refund_or_no_amount_due");
    expect(typeof refund).toBe("number");
    expect(lineX(run, "0.part1.4_refund_amended_return")).toBe(refund);
  });

  it("line 1 is Form 540 2EZ line 35, and line 7 with no original refund", () => {
    // Withholding of $2,000: the corrected Form 540 2EZ owes; nothing was paid or refunded before.
    const run = on2ez(
      factsWith({
        [W2_KEY]: { ...w2, box17: 2000 },
        [CA_AMENDED_RETURN_KEY]: {
          ...original,
          originalRefund: 0,
          originalAppliedToEstimatedTax: 0,
          paidAfterFiling: 0,
        },
      }),
    );
    const owed = run.value("form-540-2ez", "3.line.35_amount_you_owe");
    expect(owed).toBeGreaterThan(0);
    expect(lineX(run, "0.part1.1_amount_owed_amended_return")).toBe(owed);
    expect(lineX(run, "0.part1.7_amount_you_owe")).toBe(owed);
  });
});

describe("Schedule X on Form 540NR", () => {
  it("reads Form 540NR, not Form 540: Part I waits while Form 540NR waits for its answers", () => {
    const run = evaluate(base.facts, [
      decision("decisions.scope.ca_residency", "part_year"),
      decision("decisions.scope.must_file_540nr", true),
    ]);
    expect(run.files("form-540")).toBe(false);
    expect(run.value("form-540nr", "4.line.125_refund_or_no_amount_due")).toBeUndefined();
    expect(lineX(run, "0.part1.4_refund_amended_return")).toBeUndefined();
    expect(xGap(run, "0.part1.4_refund_amended_return")).toBe(false);
  });
});

describe("Schedule X header and Part II", () => {
  it("prints the name and SSN", () => {
    const run = evaluate();
    expect(lineX(run, "0.header.name")).toBe("Zaida Fenmarsh");
    expect(lineX(run, "0.header.ssn_or_itin")).toBe("400000581");
  });

  it("uses California filing status for the header name when federal and California statuses differ", () => {
    const extraFact = (category: string, key: string, value: unknown): TaxFactRow => ({
      ...factOf(W2_KEY),
      id: `f-${key}`,
      category,
      key,
      value,
    });
    const spouseFacts = [
      extraFact("identity", SPOUSE_KEYS.firstName, "Morgan"),
      extraFact("identity", SPOUSE_KEYS.lastName, "Fenmarsh"),
    ];
    // Federal single, California married/RDP filing jointly -> both names.
    const rdpJoint = evaluate([
      ...base.facts,
      ...spouseFacts,
      extraFact("other", CA_FILING_STATUS_KEY, "married_filing_jointly"),
    ]);
    expect(lineX(rdpJoint, "0.header.name")).toBe("Zaida Fenmarsh & Morgan Fenmarsh");
    // Federal married filing jointly, California married filing separately -> taxpayer only.
    const caSeparate = evaluate(
      [
        ...base.facts,
        ...spouseFacts,
        extraFact("other", CA_FILING_STATUS_KEY, "married_filing_separately"),
      ],
      [decision("decisions.scope.filing_status", "married_filing_jointly")],
    );
    expect(lineX(caSeparate, "0.header.name")).toBe("Zaida Fenmarsh");
  });

  it("checks the stated boxes and leaves the others unchecked", () => {
    const run = evaluate(
      withOriginal({ reasons: [CA_AMENDED_RETURN_REASONS.a, CA_AMENDED_RETURN_REASONS.m] }),
    );
    expect(lineX(run, "0.part2.1a_protective_claim_for_refund")).toBe(true);
    expect(lineX(run, "0.part2.1m_other")).toBe(true);
    expect(lineX(run, "0.part2.1g_error_on_original_return")).toBe(false);
  });

  it("prints the explanation; one longer than 600 characters is a gap", () => {
    expect(lineX(evaluate(), "0.part2.2_explanation_of_changes")).toBe(original.explanation);
    const run = evaluate(withOriginal({ explanation: "x".repeat(601) }));
    expect(xGap(run, "0.part2.2_explanation_of_changes")).toBe(true);
    const edge = evaluate(withOriginal({ explanation: "x".repeat(600) }));
    expect(lineX(edge, "0.part2.2_explanation_of_changes")).toBe("x".repeat(600));
  });
});
