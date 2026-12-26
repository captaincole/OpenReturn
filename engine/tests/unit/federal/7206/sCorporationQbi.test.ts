/*
 * A health plan under an S corporation and the QBI of its K-1 (DECISION
 * qbi-2): line 14 comes off the section 199A statement's QBI. The synthetic
 * gareth return is the base (married filing jointly): $90,000 of Medicare
 * wages from the corporation, $45,000 of QBI on its K-1, and a $12,000
 * qualified loss carried from 2024. The corporation pays $6,000 of premiums
 * and adds them to box 1 of the W-2.
 */

import { describe, expect, it } from "vitest";
import {
  makeK1HoldingFactKey,
  makeSCorporationK1FactKey,
  makeSelfEmployedHealthPlanFactKey,
  makeW2FactKey,
  type K1HoldingFactValue,
  type SCorporationK1FactValue,
  type SelfEmployedHealthPlanFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { garethScenario as base } from "../../../scenarios/synthetic/gareth/index.js";

const W2_KEY = makeW2FactKey("kore-springs-stables");
const HOLDING_KEY = makeK1HoldingFactKey("kore-springs-stables");
const K1_KEY = makeSCorporationK1FactKey("kore-springs-stables");
const FARRIER_EIN = "00-0007205";

const stated = <T>(key: string) => base.facts.find((fact) => fact.key === key)!.value as T;

const extraFact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

const w2 = (value: Partial<W2FactValue> = {}) =>
  extraFact("wages", W2_KEY, { ...stated<W2FactValue>(W2_KEY), box1: 96000, ...value });

const plan = (value: Partial<SelfEmployedHealthPlanFactValue> = {}) =>
  extraFact("health_coverage", makeSelfEmployedHealthPlanFactKey("stables"), {
    description: "The stables' plan",
    establishedUnder: { kind: "s_corporation", factKey: W2_KEY },
    healthPremiums: 6000,
    ...value,
  });

/* A second S corporation, with $10,000 of QBI. */
const farrier = (value: Partial<SCorporationK1FactValue> = {}, owner?: "taxpayer" | "spouse") => [
  extraFact("k1", makeSCorporationK1FactKey("caemlyn-farrier"), {
    form: "1120-S",
    entityName: "Caemlyn Farrier, Inc.",
    entityEin: FARRIER_EIN,
    boxes: [{ box: "1", amount: 10000 }],
    section199A: {
      businessName: "Caemlyn Farrier, Inc.",
      qualifiedBusinessIncome: 10000,
      w2Wages: 0,
      qualifiedPropertyUbia: 0,
    },
    ...value,
  }),
  extraFact("k1", makeK1HoldingFactKey("caemlyn-farrier"), {
    owner: owner ?? "taxpayer",
    materiallyParticipated: true,
    allInvestmentAtRisk: true,
    stockBasisAtStart: 50000,
    stockAcquiredAs: "original_shareholder",
  } satisfies K1HoldingFactValue),
];

const k1WithQbi = (qualifiedBusinessIncome: number) => {
  const k1 = stated<SCorporationK1FactValue>(K1_KEY);
  return extraFact("k1", K1_KEY, {
    ...k1,
    section199A: { ...k1.section199A, qualifiedBusinessIncome },
  });
};

function evaluate(...facts: TaxFactRow[]) {
  const keys = new Set(facts.map((fact) => fact.key));
  const result = evaluateScenario({
    filing: { id: "s-corporation-plan-qbi", taxYear: base.taxYear },
    facts: [...base.facts.filter((fact) => !keys.has(fact.key)), ...facts],
    decisions: base.decisions,
    authEmail: null,
  });
  const fields = [...result.forms.values()].flatMap((form) => form.fields);
  const field = (id: string) => fields.find((each) => each.fieldId === id)?.result;
  return {
    pending: pendingInputs(result),
    blankBehindGap: fields
      .filter(({ result: found }) => !found.ok && found.behindGap !== undefined)
      .map(({ fieldId }) => fieldId),
    files: (formId: string) => {
      const mustFile = result.forms.get(formId)?.mustFile;
      return mustFile?.ok ? mustFile.value : undefined;
    },
    value: (id: string) => {
      const found = field(id);
      return found?.ok ? found.value : undefined;
    },
    reason: (id: string) => {
      const found = field(id);
      return found?.ok === false ? found.reason : undefined;
    },
  };
}

const ROW_I = "form-8995.0.line.1i_c";
const ROW_II = "form-8995.0.line.1ii_c";

describe("the plan's deduction comes off the QBI of its S corporation's K-1", () => {
  /*
   * Form 1040 line 9: 96,000 + 300 + 33,000 = 129,300; line 10 is the 6,000,
   * so line 11a is 123,300. Form 8995: 45,000 - 6,000 = 39,000; less the 12,000
   * carried loss, 27,000; 20% is 5,400. Line 15: 123,300 - 33,400 - 5,400 =
   * 84,500. Tax table, 84,500 to 84,550: 2,385 + 12% of (84,525 - 23,850) =
   * 9,666. Withheld 9,800, so 134 comes back.
   */
  it.each([
    ["schedule-1.1.line.17", 6000],
    ["form-1040.line.11a", 123300],
    [ROW_I, 39000],
    ["form-8995.0.line.2", 39000],
    ["form-8995.0.line.4", 27000],
    ["form-8995.0.line.15", 5400],
    ["form-1040.line.13a", 5400],
    ["form-1040.line.15", 84500],
    ["form-1040.line.16", 9666],
    ["form-1040.line.24", 9666],
    ["form-1040.line.35a", 134],
  ])("%s is %d", (id, amount) => {
    expect(evaluate(w2(), plan()).value(id)).toBe(amount);
  });

  it("no line of the return is blank behind a gap", () => {
    expect(evaluate(w2(), plan()).blankBehindGap).toEqual([]);
  });

  it("premiums above the Medicare wages take off only the wages (line 14)", () => {
    const run = evaluate(w2({ box5: 4000 }), plan());
    expect(run.value("schedule-1.1.line.17")).toBe(4000);
    expect(run.value(ROW_I)).toBe(41000);
  });

  it("a deduction above the QBI is a loss that carries to 2026", () => {
    // 4,000 - 6,000 = -2,000; with the 12,000 carried in, line 16 carries out 14,000.
    const run = evaluate(w2(), plan(), k1WithQbi(4000));
    expect(run.value(ROW_I)).toBe(-2000);
    expect(run.value("form-8995.0.line.15")).toBe(0);
    expect(run.value("form-8995.0.line.16")).toBe(14000);
  });

  /*
   * Line 11a: 506,000 + 300 + 33,000 - 6,000 = 533,300, so the W-2 wage limit
   * applies in full: 50% of the statement's 90,000. Schedule C (Form 8995-A)
   * nets the 12,000 carried loss: line 2 is 27,000 and the deduction 5,400.
   */
  it("Form 8995-A: line 2 takes the deduction off, line 4 stays the statement's W-2 wages", () => {
    const run = evaluate(w2({ box1: 506000, box5: 500000 }), plan());
    expect(run.value("form-8995-a-schedule-c.0.line.1_col_a_qbi_a")).toBe(39000);
    expect(run.value("form-8995-a.0.line.2_a")).toBe(27000);
    expect(run.value("form-8995-a.0.line.4_a")).toBe(90000);
    expect(run.value("form-1040.line.13a")).toBe(5400);
  });

  /* 4,000 - 6,000: only the deduction makes the QBI a loss, which the statement's 4,000 does not show. */
  it("Form 8995-A: a loss that only the plan makes files Schedule C", () => {
    const holding = stated<K1HoldingFactValue>(HOLDING_KEY);
    const run = evaluate(
      w2({ box1: 506000, box5: 500000 }),
      plan(),
      k1WithQbi(4000),
      extraFact("k1", HOLDING_KEY, {
        ...holding,
        stockBasisAtStart: 50000,
        carriedLosses: undefined,
        carriedQualifiedBusinessLoss: undefined,
      }),
    );
    expect(run.value("form-8995-a-schedule-c.0.line.1_col_a_qbi_a")).toBe(-2000);
    expect(run.files("form-8995-a-schedule-c")).toBe(true);
    expect(run.value("form-1040.line.13a")).toBe(0);
  });
});

describe("which K-1 is the plan's: the EIN of the W-2 the plan names", () => {
  it("two S corporations: only the plan's gives up QBI", () => {
    const run = evaluate(w2(), plan(), ...farrier());
    expect([run.value(ROW_I), run.value(ROW_II)]).toEqual([39000, 10000]);
  });

  it("both spouses hold the corporation: the plan comes off its owner's K-1", () => {
    const spouseW2Key = makeW2FactKey("kore-springs-stables-spouse");
    const run = evaluate(
      w2(),
      extraFact("wages", spouseW2Key, {
        ...stated<W2FactValue>(W2_KEY),
        owner: "spouse",
        employee: undefined,
      }),
      ...farrier({ entityEin: stated<W2FactValue>(W2_KEY).employerEin }, "spouse"),
      plan({ establishedUnder: { kind: "s_corporation", factKey: spouseW2Key } }),
    );
    expect([run.value(ROW_I), run.value(ROW_II)]).toEqual([45000, 4000]);
  });

  it("the plan's K-1 has no section 199A statement: the other corporation's QBI stands", () => {
    const k1 = stated<SCorporationK1FactValue>(K1_KEY);
    const noStatement = extraFact("k1", K1_KEY, { ...k1, section199A: undefined });
    const run = evaluate(w2(), plan(), noStatement, ...farrier());
    expect(run.value(ROW_I)).toBe(10000);
  });

  it("no K-1 has the W-2's EIN: every S corporation's QBI is a gap", () => {
    const run = evaluate(w2({ employerEin: "00-0007299" }), plan());
    expect(run.value("schedule-1.1.line.17")).toBe(6000);
    expect(run.reason(ROW_I)).toContain("no Schedule K-1 (Form 1120-S) on the return");
  });

  it("a plan whose Form 7206 is a gap keeps the QBI of its corporation a gap, and no other", () => {
    const run = evaluate(w2({ box5: undefined }), plan(), ...farrier());
    expect(run.reason(ROW_I)).toContain("no Medicare wages (box 5)");
    expect(run.value(ROW_II)).toBe(10000);
  });
});

// A clean 2025 statement with no prior-year losses, for the limits and the matching rules.
const stables = (qbi: number, wages = 90000) => {
  const k1 = stated<SCorporationK1FactValue>(K1_KEY);
  return [
    extraFact("k1", K1_KEY, {
      ...k1,
      boxes: [
        { box: "1", amount: qbi },
        { box: "17", code: "V" },
      ],
      section199A: { ...k1.section199A, qualifiedBusinessIncome: qbi, w2Wages: wages },
    } satisfies SCorporationK1FactValue),
    extraFact("k1", HOLDING_KEY, {
      owner: "taxpayer",
      materiallyParticipated: true,
      allInvestmentAtRisk: true,
      stockBasisAtStart: 50000,
      stockAcquiredAs: "original_shareholder",
    } satisfies K1HoldingFactValue),
  ];
};

/* Other pay keeps the taxable income limit above 20% of QBI even with low box 5 wages. */
const otherPay = (amount: number) =>
  extraFact("wages", makeW2FactKey("other-job"), {
    owner: "spouse",
    employerName: "Two Rivers Supplies",
    employerEin: "00-0007298",
    box1: amount,
    box2: 0,
    box5: amount,
  } satisfies W2FactValue);

describe("the shareholder's own deduction, once per business", () => {
  it.each([
    [60000, 6000, 44000, 8800],
    [6000, 6000, 44000, 8800],
    [4000, 4000, 46000, 9200],
    [0, 0, 50000, 10000],
  ])(
    "box 5 of %d caps Schedule 1 and the same amount comes off QBI",
    (box5, allowed, qbi, deduction) => {
      // No punctuation on the W-2, a dash on the K-1.
      const run = evaluate(
        ...stables(50000),
        w2({ employerEin: "000007204", box1: box5 + 6000, box5 }),
        otherPay(70000),
        plan(),
      );
      expect(run.value("schedule-1.1.line.17")).toBe(allowed);
      expect(run.value(ROW_I)).toBe(qbi);
      expect(run.value("form-1040.line.13a")).toBe(deduction);
    },
  );

  it("a zero section 199A amount can become a loss", () => {
    const run = evaluate(...stables(0), w2(), plan());
    expect(run.value(ROW_I)).toBe(-6000);
    expect(run.value("form-8995.0.line.16")).toBe(6000);
    expect(run.value("form-1040.line.13a")).toBe(0);
  });

  it("two plans share one wage limit and one deduction on Form 7206", () => {
    const dental = {
      ...plan({ healthPremiums: 2000 }),
      key: makeSelfEmployedHealthPlanFactKey("dental"),
      id: "f-dental",
    };
    const run = evaluate(
      ...stables(50000),
      w2({ box1: 15000, box5: 7000 }),
      otherPay(70000),
      plan(),
      dental,
    );
    expect(run.value("form-7206.0.line.14_se_health_insurance_deduction")).toBe(7000);
    expect(run.value("schedule-1.1.line.17")).toBe(7000);
    expect(run.value(ROW_I)).toBe(43000);
    expect(run.value("form-1040.line.13a")).toBe(8600);
  });

  it("Form 8995-A still limits $8,800 to 50% of $10,000 of allocable wages", () => {
    const run = evaluate(
      ...stables(50000, 10000),
      w2({ box1: 16000, box5: 10000 }),
      otherPay(550000),
      plan(),
    );
    expect(run.value("form-8995-a.0.line.2_a")).toBe(44000);
    expect(run.value("form-8995-a.0.line.4_a")).toBe(10000);
    expect(run.value("form-1040.line.13a")).toBe(5000);
  });

  it("no health plan leaves the full statement and no new questions", () => {
    const run = evaluate(...stables(50000));
    expect(run.value(ROW_I)).toBe(50000);
    expect(run.value("form-1040.line.13a")).toBe(10000);
    expect(run.pending.pendingFacts).toEqual([]);
  });
});

describe("a W-2 must identify one K-1 before its deduction changes QBI", () => {
  const sameEmployer = {
    entityEin: stated<W2FactValue>(W2_KEY).employerEin,
    section199A: {
      qualifiedBusinessIncome: 10000,
      w2Wages: 18000,
      qualifiedPropertyUbia: 0,
      specifiedService: false,
    },
  };

  it.each(["spouse", undefined] as const)(
    "the sole K-1 identifies the business when the W-2 owner is %s",
    (owner) => {
      const run = evaluate(...stables(50000), w2({ owner, employee: undefined }), plan());
      expect(run.value(ROW_I)).toBe(44000);
      expect(run.value("form-1040.line.13a")).toBe(8800);
      expect(run.pending.pendingFacts).toEqual([]);
    },
  );

  it("a sole match with zero wages needs no owner to assign a deduction", () => {
    const run = evaluate(
      ...stables(50000),
      w2({ owner: undefined, employee: undefined, box5: 0 }),
      plan(),
    );
    expect(run.value(ROW_I)).toBe(50000);
    expect(run.pending.pendingFacts).toEqual([]);
  });

  it("both spouses hold the corporation and the W-2 does not identify one of them", () => {
    const run = evaluate(
      w2({ owner: undefined, employee: undefined }),
      plan(),
      ...farrier(sameEmployer, "spouse"),
    );
    expect(run.value("schedule-1.1.line.17")).toBe(6000);
    expect(run.value("form-1040.line.13a")).toBeUndefined();
    expect(run.value(ROW_I)).toBeUndefined();
    expect(run.value(ROW_II)).toBeUndefined();
    expect(run.pending.pendingFacts).toContain(W2_KEY);
    const resolved = evaluate(
      w2({ owner: "spouse", employee: undefined }),
      plan(),
      ...farrier(sameEmployer, "spouse"),
    );
    expect([resolved.value(ROW_I), resolved.value(ROW_II)]).toEqual([45000, 4000]);
    expect(resolved.pending.pendingFacts).not.toContain(W2_KEY);
  });

  it("Form 8995-A also waits for the owner, then reduces just the spouse's row", () => {
    const facts = [...stables(50000), ...farrier(sameEmployer, "spouse"), otherPay(550000), plan()];
    const open = evaluate(...facts, w2({ owner: undefined, employee: undefined }));
    expect(open.pending.pendingFacts).toContain(W2_KEY);
    expect(open.value("form-1040.line.13a")).toBeUndefined();
    const resolved = evaluate(...facts, w2({ owner: "spouse", employee: undefined }));
    expect(resolved.value("form-8995-a.0.line.2_a")).toBe(50000);
    expect(resolved.value("form-8995-a.0.line.2_b")).toBe(4000);
    expect(resolved.value("form-1040.line.13a")).toBe(10800);
    expect(resolved.pending.pendingFacts).not.toContain(W2_KEY);
  });

  it("the K-1 holder can be missing even with the W-2 owner known", () => {
    const holding = extraFact("k1", HOLDING_KEY, {
      ...stated<K1HoldingFactValue>(HOLDING_KEY),
      owner: undefined,
    });
    const run = evaluate(w2(), plan(), holding, ...farrier(sameEmployer, "spouse"));
    expect(run.value(ROW_I)).toBeUndefined();
    expect(run.pending.pendingFacts).toContain(HOLDING_KEY);
  });

  it.each([0, 60000])("missing premiums at box 5 of %d do not count as a stated zero", (box5) => {
    const incomplete = plan({ healthPremiums: undefined });
    const run = evaluate(w2({ box5 }), incomplete);
    expect(run.pending.pendingFacts).toContain(incomplete.key);
    expect(run.value("schedule-1.1.line.17")).toBeUndefined();
    expect(run.value("form-1040.line.13a")).toBeUndefined();
  });

  it("two matches for one owner leave the return open in either fact order", () => {
    const first = stables(50000);
    const second = farrier(sameEmployer);
    for (const rows of [
      [...first, ...second],
      [...second, ...first],
    ]) {
      const run = evaluate(w2(), plan(), ...rows);
      expect(run.value(ROW_I)).toBeUndefined();
      expect(run.value(ROW_II)).toBeUndefined();
      expect(run.value("form-1040.line.13a")).toBeUndefined();
      expect(run.reason(ROW_I)).toContain("more than one Schedule K-1");
    }
  });

  it.each([
    [0, 6000],
    [90000, 0],
  ])("box 5 of %d and premiums of %d leave no deduction to match", (box5, healthPremiums) => {
    const run = evaluate(
      ...stables(50000),
      w2({ employerEin: "00-0007299", box5 }),
      plan({ healthPremiums }),
    );
    expect(run.value("schedule-1.1.line.17")).toBe(0);
    expect(run.value(ROW_I)).toBe(50000);
    expect(run.value("form-1040.line.13a")).toBe(10000);
    expect(run.pending.pendingFacts).toEqual([]);
  });
});
