/*
 * Law-audit findings of Form 1310 (docs/law-audit/fixes/1310.md): who files when
 * Form 1040 line 35a waits, is a gap or holds no refund; line A for a surviving
 * spouse; the second copy's line B; and line C when a personal representative
 * must file. The synthetic demira scenario is the base (both spouses died; their
 * daughter claims on line C).
 */

import { describe, expect, it } from "vitest";
import {
  DATE_OF_DEATH_KEYS,
  makeDeceasedRefundClaimFactKey,
  makeW2FactKey,
  type DeceasedRefundClaimFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { demiraScenario as base } from "../../../scenarios/synthetic/demira/index.js";

const FORM = "form-1310";
const TAXPAYER_CLAIM = makeDeceasedRefundClaimFactKey("taxpayer");
const SPOUSE_CLAIM = makeDeceasedRefundClaimFactKey("spouse");
const DEMIRA_W2 = makeW2FactKey("riverpoint-library");
const OREN_W2 = makeW2FactKey("latah-creek-hardware");
const REFUND_KEY = "decisions.refund.refund_full_overpayment_federal";

const valueOf = (key: string) => base.facts.find((fact) => fact.key === key)!.value as object;
const baseClaim = valueOf(TAXPAYER_CLAIM) as DeceasedRefundClaimFactValue;

function factsWith(changes: Record<string, unknown>): TaxFactRow[] {
  return base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
}

/* No tax withheld: Form 1040 line 35a holds no refund. */
const NO_REFUND = {
  [DEMIRA_W2]: { ...valueOf(DEMIRA_W2), box2: 0 },
  [OREN_W2]: { ...valueOf(OREN_W2), box2: 0 },
};

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const withStatus = (status: string) =>
  base.decisions.map((each) =>
    each.decisionKey === "decisions.scope.filing_status" ? { ...each, decision: status } : each,
  );

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-1310-law-audit", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const line = (id: string) => {
    const found = field(FORM, id);
    return found?.ok ? found.value : undefined;
  };
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    missing: form?.missingInputs ?? [],
    field,
    line,
  };
}

const partOne = (run: ReturnType<typeof evaluate>) => [
  run.line("0.part1.line_a_surviving_spouse_reissue"),
  run.line("0.part1.line_b_personal_representative"),
  run.line("0.part1.line_c_other_person_for_estate"),
];

const onlyDemiraDied = (claim: DeceasedRefundClaimFactValue, extra: Record<string, unknown> = {}) =>
  factsWith({
    [DATE_OF_DEATH_KEYS.spouse]: undefined,
    [SPOUSE_CLAIM]: undefined,
    [TAXPAYER_CLAIM]: claim,
    ...extra,
  });

describe("1310-F1: line 35a that waits does not drop the form (who-must-file::b01)", () => {
  it("line 35a waits and the claim lacks an answer: the form files and asks", () => {
    const claim = { ...baseClaim, payOutUnderStateLaw: undefined };
    const decisions = base.decisions.filter((each) => each.decisionKey !== REFUND_KEY);
    const run = evaluate(factsWith({ [TAXPAYER_CLAIM]: claim }), decisions);
    expect(run.field("form-1040", "line.35a")?.ok).toBe(false);
    expect(run.files).toBe(true);
    expect(run.missing).toContain(TAXPAYER_CLAIM);
  });

  it("the explicit decision true keeps the form with no refund", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_1310", true)];
    expect(evaluate(factsWith(NO_REFUND), decisions).files).toBe(true);
  });
});

describe("1310-F2: line A does not need a refund on line 35a (line-a::b01)", () => {
  it("a surviving spouse with a joint-name check files line A with no refund", () => {
    const run = evaluate(
      onlyDemiraDied({ claimantRole: "surviving_spouse", jointNameCheckReceived: true }, NO_REFUND),
    );
    expect(run.files).toBe(true);
    expect(partOne(run)).toEqual([true, false, false]);
  });
});

describe("1310-F3: a joint-name check is line A on any return (line-a::b01, line-c::b01)", () => {
  it("a surviving spouse on a separate return with a joint-name check: line A, no Part II", () => {
    const run = evaluate(
      onlyDemiraDied({ claimantRole: "surviving_spouse", jointNameCheckReceived: true }),
      withStatus("married_filing_separately"),
    );
    expect(partOne(run)).toEqual([true, false, false]);
    expect(run.missing).toEqual([]);
  });
});

describe("1310-F4: the second copy's line B keeps the forms (specific-instructions::b01)", () => {
  it("Oren's representative claims on Form 1040-X with no refund: the forms file", () => {
    const representative: DeceasedRefundClaimFactValue = {
      claimantRole: "personal_representative",
      claimOn: "form_1040x",
      claimant: baseClaim.claimant,
    };
    const run = evaluate(factsWith({ ...NO_REFUND, [SPOUSE_CLAIM]: representative }));
    expect(run.files).toBe(true);
  });
});

describe("1310-F5: line 2a or 2b Yes: the personal representative must file (face-part-ii::b01)", () => {
  it.each([
    ["2a", { courtAppointedRepresentative: true, representativeWillBeAppointed: undefined }],
    ["2b", { courtAppointedRepresentative: false, representativeWillBeAppointed: true }],
  ])("line %s Yes: the line C claim is a gap", (_, answers) => {
    const claim = { ...baseClaim, ...answers };
    const run = evaluate(factsWith({ [TAXPAYER_CLAIM]: claim, [SPOUSE_CLAIM]: undefined }));
    const lineC = run.field(FORM, "0.part1.line_c_other_person_for_estate");
    expect(lineC).toMatchObject({ ok: false, unsupported: true });
  });
});
