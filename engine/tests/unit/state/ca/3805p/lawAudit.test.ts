/*
 * FTB 3805P law-audit fixes (docs/law-audit/fixes/3805p.md), each on a whole
 * return. The base is the kerene filer (single, born 1981, a full-year
 * California resident who files Form 540) with her 1099-Rs and her 1099-SA
 * taken out, so each test adds only the distributions it needs.
 */

import { describe, expect, it } from "vitest";
import {
  ARCHER_MSA_KEYS,
  makeCaliforniaEarlyDistributionExceptionKey,
  makeDisasterRetirementFactKey,
  makeEarlyDistributionExceptionKey,
  makeHsaDistributionFactKey,
  makeRetirementDistributionFactKey,
  makeRothIraFactKey,
  makeTraditionalIraFactKey,
  type RetirementDistributionFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { kereneDecisions } from "../../../../scenarios/synthetic/kerene/decisions.js";
import { kereneFacts } from "../../../../scenarios/synthetic/kerene/facts.js";

const template = kereneFacts[0];
const base = kereneFacts.filter(
  (each) => each.category !== "retirement" && each.category !== "hsa",
);

const fact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});
const KEY = (id: string) => makeRetirementDistributionFactKey("payer", id);
const row = (id: string, value: Partial<RetirementDistributionFactValue>) =>
  fact("retirement", KEY(id), {
    payerName: "Payer",
    box1: value.box2a ?? 0,
    box7IraSepSimple: false,
    ...value,
  });
const exception = (id: string, number: string, amount: number) =>
  fact("retirement", makeEarlyDistributionExceptionKey("payer", id), { number, amount });
const traditionalIra = (value: object) =>
  fact("retirement", makeTraditionalIraFactKey("taxpayer"), {
    basisPriorYears: 0,
    yearEndValue: 0,
    rolledOver: 0,
    convertedToRoth: 0,
    nondeductibleContributions: 0,
    contributionsMadeIn2026: 0,
    ...value,
  });
const rothIra = (value: object) => fact("retirement", makeRothIraFactKey("taxpayer"), value);

function evaluate(extra: TaxFactRow[], decisions: AIDecisionRow[] = kereneDecisions) {
  const result = evaluateScenario({
    filing: { id: "form-3805p-law-audit", taxYear: 2025 },
    facts: [...base, ...extra],
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const evaluated = result.forms.get(formId);
    return evaluated?.mustFile.ok ? evaluated.mustFile.value : undefined;
  };
  return {
    files,
    field,
    value,
    missing: result.forms.get("form-3805p")?.missingInputs ?? [],
    part1: [
      value("form-3805p", "0.part1.line_1_early_distributions_in_income"),
      value("form-3805p", "0.part1.line_2_distributions_not_subject_to_tax"),
      value("form-3805p", "0.part1.line_2_exception_number"),
      value("form-3805p", "0.part1.line_3_amount_subject_to_additional_tax"),
      value("form-3805p", "0.part1.line_4_early_distribution_tax_due"),
    ],
    line4: field("form-3805p", "0.part1.line_4_early_distribution_tax_due"),
    line63: field("form-540", "line.63_other_taxes_credit_recapture"),
    line64: value("form-540", "line.64_total_tax"),
  };
}

const UNSUPPORTED = { ok: false, unsupported: true };
/* A blank line: no value, and not a gap. */
const isBlank = (result: unknown) =>
  (result as { ok?: boolean })?.ok === false &&
  (result as { unsupported?: boolean }).unsupported !== true;

describe("3805p-F1: California exceptions 24 and 25", () => {
  // ::line-2-…::b05: "24: Qualified disaster distributions of up to $22,000 …".
  it("a Form 8915-F qualified disaster distribution takes exception 24 on line 2", () => {
    const disaster = fact("retirement", makeDisasterRetirementFactKey("taxpayer-2024"), {
      owner: "taxpayer",
      disasterYear: 2024,
      disasters: [
        {
          femaNumber: "DR-9922-FL",
          declarationDate: "2025-01-10",
          beginningDate: "2024-12-27",
          endingDate: "2025-01-31",
          mainHomeInAreaWithLoss: true,
          onEarlierForm8915F: false,
        },
      ],
      qualifiedDisasterDistributions: [{ distributionKey: KEY("k1"), date: "2025-02-14" }],
    });
    const run = evaluate([row("k1", { box2a: 10000, box7: "1" }), disaster]);
    expect(run.part1).toEqual([10000, 10000, "24", 0, 0]);
  });

  // ::b05: "25: Distributions due to an FTB notice to withhold on a qualified retirement plan."
  it("a stated California exception 25 covers the distribution; Form 5329 still taxes it", () => {
    const run = evaluate([
      row("k1", { box2a: 10000, box7: "1" }),
      fact("retirement", makeCaliforniaEarlyDistributionExceptionKey("payer", "k1"), {
        number: "25",
        amount: 10000,
      }),
    ]);
    expect(run.part1).toEqual([10000, 10000, "25", 0, 0]);
  });
});

describe("3805p-F2: an exception on an early Roth IRA distribution", () => {
  it("exception 08 covers the Roth IRA earnings on line 1", () => {
    const run = evaluate([
      row("j1", { box1: 6000, box7: "J", box7IraSepSimple: true }),
      rothIra({ contributionBasis: 0, conversionAndRolloverBasis: 0 }),
      exception("j1", "08", 6000),
    ]);
    expect(run.part1).toEqual([6000, 6000, "08", 0, 0]);
  });
});

describe("3805p-F4: corrective distributions (box 7 codes 8 and P with 1)", () => {
  // d-definitions::b05: "Distributions of excess deferrals" are not subject to the tax.
  it("a 401(k) excess deferral returned (code 18) is not on line 1 and files no form", () => {
    const run = evaluate([row("k1", { box2a: 2000, box7: "18" })]);
    expect(run.files("form-3805p")).toBe(false);
    expect(isBlank(run.line63)).toBe(true);
  });

  // line-1::b01 "(and income earned on excess contributions to your IRAs)"; exception 21.
  it("an IRA excess contribution returned with its earnings (code 1P): exception 21", () => {
    const run = evaluate([
      row("i1", { box1: 7500, box2a: 500, box7: "1P", box7IraSepSimple: true }),
    ]);
    expect(run.part1).toEqual([500, 500, "21", 0, 0]);
  });
});

describe("3805p-F5: an indirect conversion to a Roth IRA", () => {
  // d-definitions::b05: "Distributions from a traditional IRA that are converted to a Roth IRA."
  it("the converted part is not on line 1", () => {
    const run = evaluate([
      row("i1", { box2a: 10000, box7: "1", box7IraSepSimple: true }),
      traditionalIra({ convertedToRoth: 10000 }),
    ]);
    expect(run.files("form-3805p")).toBe(false);
  });
});

describe("3805p-F6: a prohibited transaction (box 7 code 5)", () => {
  // line-1::b03: "If you were under age 59½ on the first day of the taxable year, enter on line 1 …".
  it("files, and line 1 takes the deemed distribution", () => {
    const run = evaluate([row("i1", { box2a: 20000, box7: "5", box7IraSepSimple: true })]);
    expect(run.files("form-3805p")).toBe(true);
    expect(run.part1).toEqual([20000, undefined, undefined, 20000, 500]);
    expect(run.line63).toMatchObject({ ok: true, value: 500 });
  });
});

describe("3805p-F7: a designated Roth distribution with box 10", () => {
  it("line 1 adds the amount allocable to an in-plan Roth rollover within 5 years", () => {
    const run = evaluate([row("b1", { box1: 12000, box2a: 1000, box10: 10000, box7: "1B" })]);
    expect(run.part1).toEqual([11000, undefined, undefined, 11000, 275]);
  });
});

describe("3805p-F8: an Archer MSA rolled over", () => {
  const sa = fact("hsa", makeHsaDistributionFactKey("trust", "sa1"), {
    payerName: "Trust",
    box1: 5000,
    box3: "1",
    box5: "Archer MSA",
    owner: "taxpayer",
  });
  const rolled = fact("hsa", ARCHER_MSA_KEYS.rolledOverOrExcessWithdrawn, 5000);

  it("files the form and asks how much of line 6b was rolled over; line 9 waits", () => {
    const run = evaluate([sa, rolled]);
    expect(run.files("form-3805p")).toBe(true);
    expect(run.missing).toEqual([ARCHER_MSA_KEYS.californiaRolloverPart]);
    expect(isBlank(run.field("form-3805p", "0.part3.line_9_taxable_archer_msa_distribution"))).toBe(
      true,
    );
    expect(isBlank(run.line63)).toBe(true);
  });

  it("$5,000 rolled over to an HSA: line 9 $5,000, line 10b $625, Schedule CA line 8e column C $5,000", () => {
    const run = evaluate([sa, rolled, fact("hsa", ARCHER_MSA_KEYS.californiaRolloverPart, 5000)]);
    expect(run.missing).toEqual([]);
    expect(run.value("form-3805p", "0.part3.line_9_taxable_archer_msa_distribution")).toBe(5000);
    expect(run.value("form-3805p", "0.part3.line_10b_archer_msa_tax_due")).toBe(625);
    expect(run.value("schedule-ca", "1.line.b8e_additions")).toBe(5000);
    expect(run.value("form-540", "line.63_other_taxes_credit_recapture")).toBe(625);
  });

  it("$3,000 rolled over and $2,000 of excess contributions withdrawn: line 9 $3,000, line 10b $375", () => {
    const run = evaluate([sa, rolled, fact("hsa", ARCHER_MSA_KEYS.californiaRolloverPart, 3000)]);
    expect(run.value("form-3805p", "0.part3.line_9_taxable_archer_msa_distribution")).toBe(3000);
    expect(run.value("form-3805p", "0.part3.line_10b_archer_msa_tax_due")).toBe(375);
    expect(run.value("schedule-ca", "1.line.b8e_additions")).toBe(3000);
  });
});

describe("3805p-F9: Form 540 line 63 keeps a gap in FTB 3805P", () => {
  it("a Part I gap with a Part III amount: line 63 is the gap and line 64 waits", () => {
    const run = evaluate([
      row("j1", { box1: 15000, box7: "J", box7IraSepSimple: true }),
      rothIra({ contributionBasis: 0, conversionAndRolloverBasis: 10000 }),
      fact("hsa", makeHsaDistributionFactKey("trust", "sa1"), {
        payerName: "Trust",
        box1: 2500,
        box3: "1",
        box5: "Archer MSA",
        owner: "taxpayer",
      }),
      fact("hsa", ARCHER_MSA_KEYS.qualifiedMedicalExpenses, 900),
    ]);
    expect(run.line63).toMatchObject(UNSUPPORTED);
    expect(run.line64).toBeUndefined();
  });
});

describe("3805p-F10: a resident who does not file Form 540", () => {
  // c-when-and-where-to-file::b01: "you must still complete and file this form".
  it("files FTB 3805P by itself", () => {
    const decisions = kereneDecisions.map((each) =>
      each.decisionKey === "decisions.scope.must_file_ca_540" ? { ...each, decision: false } : each,
    );
    const run = evaluate(
      [row("i1", { box2a: 10000, box7: "1", box7IraSepSimple: true })],
      decisions,
    );
    expect(run.files("form-3805p")).toBe(true);
    expect(run.part1).toEqual([10000, undefined, undefined, 10000, 250]);
  });
});

describe("3805p-F11: Part III with no Form 8853", () => {
  it("lines 9 to 11 are blank, not a gap", () => {
    const run = evaluate([row("k1", { box2a: 8000, box7: "1" })]);
    for (const id of [
      "0.part3.line_9_taxable_archer_msa_distribution",
      "0.part3.line_10a_archer_msa_tax_exception",
      "0.part3.line_10b_archer_msa_tax_due",
      "0.part3.line_11_medicare_advantage_msa_tax_due",
    ])
      expect(isBlank(run.field("form-3805p", id))).toBe(true);
  });
});

describe("3805p-F12: an early IRA distribution next to another IRA distribution", () => {
  it("an inherited IRA (code 4) and no rollover: line 1 takes the early one", () => {
    const run = evaluate([
      row("i1", { box2a: 10000, box7: "1", box7IraSepSimple: true }),
      row("i2", { box2a: 5000, box7: "4", box7IraSepSimple: true }),
      traditionalIra({}),
    ]);
    expect(run.part1).toEqual([10000, undefined, undefined, 10000, 250]);
  });

  it("a direct rollover (code G) next to it: line 1 takes the early one", () => {
    const run = evaluate([
      row("i1", { box2a: 10000, box7: "1", box7IraSepSimple: true }),
      row("i2", { box2a: 5000, box7: "G", box7IraSepSimple: true }),
      traditionalIra({ rolledOver: 5000 }),
    ]);
    expect(run.part1).toEqual([10000, undefined, undefined, 10000, 250]);
  });
});

describe("3805p-F20: an early Roth IRA distribution with conversion basis", () => {
  it("lines 1 to 4 name the gap instead of a silent blank", () => {
    const run = evaluate([
      row("j1", { box1: 15000, box7: "J", box7IraSepSimple: true }),
      rothIra({ contributionBasis: 0, conversionAndRolloverBasis: 10000 }),
    ]);
    expect(run.field("form-3805p", "0.part1.line_1_early_distributions_in_income")).toMatchObject(
      UNSUPPORTED,
    );
    expect(run.line4).toMatchObject(UNSUPPORTED);
  });
});

describe("3805p-F25: the 6% SIMPLE IRA rate", () => {
  // ::line-2-…::b06: a SIMPLE IRA distribution in its first 2 years takes 6%.
  it("a Roth SIMPLE IRA (code JS) takes 6%", () => {
    const run = evaluate([
      row("s1", { box1: 10000, box7: "JS", box7IraSepSimple: true }),
      rothIra({ contributionBasis: 0, conversionAndRolloverBasis: 0 }),
    ]);
    expect(run.part1).toEqual([10000, undefined, undefined, 10000, 600]);
  });

  it("a code S distribution rolled over leaves the 401(k) at 2½%", () => {
    const run = evaluate([
      row("k1", { box2a: 10000, box7: "1" }),
      row("s1", { box2a: 10000, box7: "S", box7IraSepSimple: true }),
      traditionalIra({ rolledOver: 10000 }),
    ]);
    expect(run.part1).toEqual([10000, undefined, undefined, 10000, 250]);
  });
});
