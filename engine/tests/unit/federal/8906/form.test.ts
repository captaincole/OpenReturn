/*
 * Form 8906 on a whole return: who files, each line, the K-1s, the gaps,
 * Schedule C (the credit is neither income nor a lower deduction) and Form
 * 3800 line 1n. The synthetic chel scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeGeneralBusinessCreditFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  type DistilledSpiritsFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import {
  PARTNERSHIP_ID,
  SPIRITS_KEY,
  WHOLESALE_KEY,
  partnershipK1,
  spirits,
  wholesale,
} from "../../../scenarios/synthetic/chel/facts.js";
import { chelScenario as base } from "../../../scenarios/synthetic/chel/index.js";

const K1_KEY = makePartnershipK1FactKey(PARTNERSHIP_ID);
const MUST_FILE = "decisions.scope.must_file_8906";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

/* The base facts with each fact for a key replaced (undefined drops it) and extra facts added. */
function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const withSpirits = (value: Partial<DistilledSpiritsFactValue>) => ({
  [SPIRITS_KEY]: { ...spirits, ...value },
});

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8906-test", taxYear: base.taxYear },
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
  const line = (id: string) => value("form-8906", id);
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, field, value, line, missing };
}

const L1 = "0.line.1_total_cases_distilled_spirits";
const L3 = "0.line.3_cases_times_cost";
const L4 = "0.line.4_credit_from_partnerships_s_corps";
const L5 = "0.line.5_distilled_spirits_credit";
const COL_A = "2.part3.1n_form_8906_col_a";
const COL_E = "2.part3.1n_form_8906_col_e";
const COL_G = "2.part3.1n_form_8906_col_g";
const SCHEDULE_3_6A = "0.line.6a";
const NET_PROFIT = "0.line.31";

describe("the chel return", () => {
  const out = evaluate(base.facts);

  it("fills every line", () => {
    expect(out.files("form-8906")).toBe(true);
    expect(out.line("0.header.taxpayer_name")).toBe("Chel Marrowby");
    expect(out.line(L1)).toBe(18176.042);
    expect(out.line(L3)).toBe(5401);
    expect(out.line(L4)).toBe(840);
    expect(out.line(L5)).toBe(6241);
    expect(out.missing("form-8906")).toEqual([]);
  });

  it("Form 3800 line 1n is line 5: the own credit as one item, and the K-1", () => {
    expect(out.value("form-3800", COL_A)).toBe(2);
    expect(out.value("form-3800", COL_E)).toBe(6241);
    expect(out.value("form-3800", COL_G)).toBe(6241);
    expect(out.value("schedule-3", SCHEDULE_3_6A)).toBe(6241);
  });

  it("the credit is neither income nor a lower deduction: Schedule C stays as stated", () => {
    expect(out.value("schedule-c", "0.line.6")).toBeUndefined();
    expect(out.value("schedule-c", "0.line.22")).toBe(wholesale.expenses?.supplies);
    expect(out.value("schedule-c", "0.line.26")).toBe(wholesale.expenses?.wages);
    expect(out.value("schedule-c", NET_PROFIT)).toBe(193000);
  });
});

describe("no spirits of the taxpayer's own business", () => {
  it("a K-1 alone does not file Form 8906 (decision A126): Form 3800 takes the K-1", () => {
    const out = evaluate(factsWith({ [SPIRITS_KEY]: undefined }));
    expect(out.files("form-8906")).toBe(false);
    // Column (a) counts items only when a line has more than one (3800/rowLines.ts).
    expect(out.value("form-3800", COL_A)).toBeUndefined();
    expect(out.value("form-3800", COL_E)).toBe(840);
  });

  it("a K-1 alone files with the decision: lines 1 and 3 blank, line 5 is line 4", () => {
    const out = evaluate(factsWith({ [SPIRITS_KEY]: undefined }), [
      ...base.decisions,
      decision(MUST_FILE, true),
    ]);
    expect(out.files("form-8906")).toBe(true);
    expect(out.line(L1)).toBeUndefined();
    expect(out.line(L3)).toBeUndefined();
    expect(out.line(L4)).toBe(840);
    expect(out.line(L5)).toBe(840);
    expect(out.value("form-3800", COL_E)).toBe(840);
  });

  it("no K-1 either: nothing changes from a return with no distilled spirits credit", () => {
    const out = evaluate(factsWith({ [SPIRITS_KEY]: undefined, [K1_KEY]: undefined }));
    expect(out.files("form-8906")).toBe(false);
    expect(out.value("form-3800", COL_E)).toBeUndefined();
    expect(out.value("schedule-3", SCHEDULE_3_6A)).toBeUndefined();
    expect(out.value("schedule-c", NET_PROFIT)).toBe(193000);
    expect(out.value("form-1040", "line.16")).toBe(24287);
  });

  it("the decision alone, with no fact and no K-1: the form files blank", () => {
    const out = evaluate(factsWith({ [SPIRITS_KEY]: undefined, [K1_KEY]: undefined }), [
      ...base.decisions,
      decision(MUST_FILE, true),
    ]);
    expect(out.files("form-8906")).toBe(true);
    expect(out.line(L5)).toBeUndefined();
    expect(out.value("form-3800", COL_E)).toBeUndefined();
  });
});

describe("only the taxpayer's own spirits", () => {
  it("line 4 is blank and line 5 is line 3", () => {
    const out = evaluate(factsWith({ [K1_KEY]: undefined }));
    expect(out.line(L4)).toBeUndefined();
    expect(out.line(L5)).toBe(5401);
    expect(out.value("form-3800", COL_A)).toBeUndefined();
    expect(out.value("form-3800", COL_E)).toBe(5401);
  });

  it("a section 5005 distiller or importer figures line 1 the same way", () => {
    const out = evaluate(factsWith(withSpirits({ claimant: "section_5005" })));
    expect(out.line(L1)).toBe(18176.042);
    expect(out.line(L5)).toBe(6241);
  });

  it("the instructions' example lot alone: 9.375 cases, a $3 credit", () => {
    const lots = [spirits.lots[2]!];
    const out = evaluate(factsWith({ ...withSpirits({ lots }), [K1_KEY]: undefined }));
    expect(out.line(L1)).toBe(9.375);
    expect(out.line(L3)).toBe(3);
    expect(out.value("form-3800", COL_E)).toBe(3);
  });

  it("one case: line 3 is $0, and Form 3800 has no own item", () => {
    const lots = [{ description: "one case", standardCases: 1 }];
    const out = evaluate(factsWith({ ...withSpirits({ lots }), [K1_KEY]: undefined }));
    expect(out.files("form-8906")).toBe(true);
    expect(out.line(L3)).toBe(0);
    expect(out.line(L5)).toBe(0);
    expect(out.value("form-3800", COL_E)).toBeUndefined();
  });

  it("two facts for two lots of records add on line 1", () => {
    const second = row("self_employment", "distilled_spirits.warehouse-2025", {
      businessKey: WHOLESALE_KEY,
      claimant: "eligible_wholesaler",
      lots: [{ description: "Tequila, standard cases", standardCases: 1000 }],
    });
    const out = evaluate(factsWith({}, [second]));
    // 19,176.042 × 0.29717 = 5,698.54.
    expect(out.line(L1)).toBe(19176.042);
    expect(out.line(L3)).toBe(5699);
    expect(out.value("form-3800", COL_A)).toBe(2);
  });

  it("excludes section 5005 lots for the same owner who is also an eligible wholesaler (IRC § 5011(a)(1)(B))", () => {
    const distilleryKey = makeBusinessFactKey("distillery");
    const distillery = row("self_employment", distilleryKey, {
      ...wholesale,
      businessName: "Marrowby Distillery",
      materiallyParticipated: false,
    });
    const section5005Fact = row("self_employment", "distilled_spirits.distillery-2025", {
      businessKey: distilleryKey,
      claimant: "section_5005",
      lots: [{ description: "Stored bourbon, standard cases", standardCases: 1000 }],
    });
    const out = evaluate(
      factsWith(
        {
          ...withSpirits({
            claimant: "eligible_wholesaler",
            lots: [{ description: "Purchased bourbon, standard cases", standardCases: 1000 }],
          }),
          [K1_KEY]: undefined,
        },
        [distillery, section5005Fact],
      ),
    );
    // 1,000 × 0.29717 = 297.17 -> $297 (section 5005 lots excluded; passive distillery does not block Form 3800).
    expect(out.line(L1)).toBe(1000);
    expect(out.line(L3)).toBe(297);
    expect(out.line(L5)).toBe(297);
    expect(out.value("form-3800", COL_E)).toBe(297);
  });

  it("allows eligible wholesaler lots for one spouse and section 5005 lots for the other on a joint return", () => {
    const spouseBusinessKey = makeBusinessFactKey("spouse-distillery");
    const spouseBusiness = row("self_employment", spouseBusinessKey, {
      ...wholesale,
      businessName: "Spouse Distillery",
      owner: "spouse",
    });
    const spouseSpirits = row("self_employment", "distilled_spirits.spouse-distillery-2025", {
      businessKey: spouseBusinessKey,
      claimant: "section_5005",
      lots: [{ description: "Stored rye, standard cases", standardCases: 1000 }],
    });
    const jointDecisions = base.decisions.map((each) =>
      each.decisionKey === "decisions.scope.filing_status"
        ? { ...each, decision: "married_filing_jointly" }
        : each,
    );
    const out = evaluate(
      factsWith(
        {
          ...withSpirits({
            claimant: "eligible_wholesaler",
            lots: [{ description: "Purchased gin, standard cases", standardCases: 1000 }],
          }),
          [K1_KEY]: undefined,
        },
        [spouseBusiness, spouseSpirits],
      ),
      jointDecisions,
    );
    // Different owners: 2,000 × 0.29717 = 594.34 -> $594.
    expect(out.line(L1)).toBe(2000);
    expect(out.line(L3)).toBe(594);
    expect(out.line(L5)).toBe(594);
    expect(out.value("form-3800", COL_E)).toBe(594);
  });
});

describe("line 4 with two K-1s that show cents (decision A96)", () => {
  const SECOND_ID = "llano-spirits";
  const withCents = { ...partnershipK1, boxes: [{ box: "15", code: "AL", amount: 420.4 }] };
  const second = { ...withCents, entityName: "Llano Spirits LLC", entityEin: "74-5528906" };
  const holding = {
    owner: "taxpayer",
    materiallyParticipated: true,
    allInvestmentAtRisk: true,
    partnershipBasisAtStart: 20000,
  };

  it("each K-1 rounds before the add: $420.40 and $420.40 give $840, as Form 3800 line 1n", () => {
    const out = evaluate(
      factsWith({ [K1_KEY]: withCents }, [
        row("k1", makePartnershipK1FactKey(SECOND_ID), second),
        row("k1", makeK1HoldingFactKey(SECOND_ID), holding),
      ]),
    );
    expect(out.line(L4)).toBe(840);
    expect(out.line(L5)).toBe(6241);
    expect(out.value("form-3800", COL_A)).toBe(3);
    expect(out.value("form-3800", COL_E)).toBe(6241);
  });
});

describe("who files", () => {
  it("the decision false with a fact: no form and no own credit, the K-1 still on Form 3800", () => {
    const out = evaluate(base.facts, [...base.decisions, decision(MUST_FILE, false)]);
    expect(out.files("form-8906")).toBe(false);
    expect(out.value("form-3800", COL_E)).toBe(840);
  });

  it("a malformed fact files the form and is asked again; lines 1, 3 and 5 wait", () => {
    const out = evaluate(factsWith(withSpirits({ lots: [] })));
    expect(out.files("form-8906")).toBe(true);
    expect(out.missing("form-8906")).toEqual([SPIRITS_KEY]);
    expect(out.missing("form-3800")).toContain(SPIRITS_KEY);
    expect(out.line(L1)).toBeUndefined();
    expect(out.line(L3)).toBeUndefined();
    expect(out.line(L4)).toBe(840);
    expect(out.line(L5)).toBeUndefined();
  });

  it("a lot with both shapes is malformed", () => {
    const lots = [
      { description: "both", standardCases: 5, bottles: 60, bottleMilliliters: 750, proof: 80 },
    ];
    const out = evaluate(factsWith(withSpirits({ lots } as never)));
    expect(out.missing("form-8906")).toEqual([SPIRITS_KEY]);
  });

  it("a claimant that is neither kind is malformed", () => {
    const out = evaluate(factsWith(withSpirits({ claimant: "retailer" } as never)));
    expect(out.missing("form-8906")).toEqual([SPIRITS_KEY]);
  });
});

describe("gaps", () => {
  it("spirits that name no business on the return", () => {
    const out = evaluate(factsWith(withSpirits({ businessKey: makeBusinessFactKey("elsewhere") })));
    expect(isGap(out.field("form-8906", L1))).toBe(true);
    expect(isGap(out.field("form-8906", L3))).toBe(true);
    expect(isGap(out.field("form-8906", L5))).toBe(true);
    expect(isGap(out.field("form-3800", COL_E))).toBe(true);
  });

  it("a K-1 code AL with no amount: line 4 and line 5 are a gap", () => {
    const noAmount = { ...partnershipK1, boxes: [{ box: "15", code: "AL" }] };
    const out = evaluate(factsWith({ [K1_KEY]: noAmount }));
    expect(isGap(out.field("form-8906", L4))).toBe(true);
    expect(isGap(out.field("form-8906", L5))).toBe(true);
    expect(out.line(L3)).toBe(5401);
  });

  it("a stated Form 3800 line 1n credit is a gap: Form 8906 figures it", () => {
    const stated = row("other", makeGeneralBusinessCreditFactKey("spirits"), {
      sourceForm: "8906",
      line: "1n",
      amount: 500,
      passive: false,
    });
    const out = evaluate(factsWith({}, [stated]));
    expect(isGap(out.field("form-3800", COL_G))).toBe(true);
  });
});

describe("Form 3800 column (d) or (e)", () => {
  it("an owner who does not materially participate: a passive credit the engine does not limit, a gap", () => {
    const out = evaluate(
      factsWith({ [WHOLESALE_KEY]: { ...wholesale, materiallyParticipated: false } }),
    );
    expect(out.line(L3)).toBe(5401);
    expect(isGap(out.field("form-3800", COL_E))).toBe(true);
  });

  it("line G not answered: Form 3800 waits on the business", () => {
    const out = evaluate(
      factsWith({ [WHOLESALE_KEY]: { ...wholesale, materiallyParticipated: undefined } }),
    );
    expect(out.missing("form-3800")).toContain(WHOLESALE_KEY);
  });
});

describe("a spouse's business on a separate return", () => {
  it("is not on this return: Form 8906 does not file for it", () => {
    const decisions = base.decisions.map((each) =>
      each.decisionKey === "decisions.scope.filing_status"
        ? { ...each, decision: "married_filing_separately" }
        : each,
    );
    const out = evaluate(
      factsWith({ [WHOLESALE_KEY]: { ...wholesale, owner: "spouse" }, [K1_KEY]: undefined }),
      decisions,
    );
    expect(out.files("form-8906")).toBe(false);
    expect(out.value("form-3800", COL_E)).toBeUndefined();
  });
});
