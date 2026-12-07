/*
 * Schedule P (Form 8865) on a whole return: who files, one copy per
 * partnership, the pending input, the gaps, and that nothing reaches the
 * individual's own forms. The synthetic amico scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignPartnershipFactKey,
  makeForeignPartnershipSchedulePKey,
  type ForeignPartnershipFactValue,
  type ForeignPartnershipSchedulePFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolve8865SchedulePInfo } from "../../../../src/federal/8865-schedule-p/resolveInfo.js";
import { form8865SchedulePSpec } from "../../../../src/federal/8865-schedule-p/spec.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { amicoScenario as base } from "../../../scenarios/synthetic/amico/index.js";

const FORM = "form-8865-schedule-p";
const DECISION = "decisions.scope.must_file_8865_schedule_p";
const PARTNERSHIP_KEY = makeForeignPartnershipFactKey("corticeira");
const SCHEDULE_P_KEY = makeForeignPartnershipSchedulePKey("corticeira");
const partnershipRow = base.facts.find((fact) => fact.key === PARTNERSHIP_KEY)!;
const schedulePRow = base.facts.find((fact) => fact.key === SCHEDULE_P_KEY)!;
const partnershipValue = partnershipRow.value as ForeignPartnershipFactValue;
const schedulePValue = schedulePRow.value as ForeignPartnershipSchedulePFactValue;
const otherFacts = base.facts.filter((fact) => !fact.key.startsWith("foreign_partnership."));
const withoutScheduleP = base.facts.filter((fact) => fact.key !== SCHEDULE_P_KEY);

const partnership = (
  value: Partial<ForeignPartnershipFactValue>,
  slug = "corticeira",
): TaxFactRow => ({
  ...partnershipRow,
  id: `f-${slug}`,
  key: makeForeignPartnershipFactKey(slug),
  value: { ...partnershipValue, ...value },
});

const scheduleP = (value: unknown, slug = "corticeira"): TaxFactRow => ({
  ...schedulePRow,
  id: `f-${slug}-schedule-p`,
  key: makeForeignPartnershipSchedulePKey(slug),
  value,
});

const decided = (value: boolean): AIDecisionRow => ({
  ...base.decisions[0],
  id: "d-8865-schedule-p",
  decisionKey: DECISION,
  decision: value,
});

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-p-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const found = result.forms.get(formId);
    return found?.mustFile.ok ? found.mustFile.value : undefined;
  };
  const field = (id: string) =>
    result.forms.get(FORM)?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const valuesOf = (formId: string) =>
    Object.fromEntries(
      (result.forms.get(formId)?.fields ?? []).map((each) => [each.fieldId, each.result]),
    );
  const pending = () => {
    const { pendingFacts, pendingDecisions } = pendingInputs(result);
    return [...pendingFacts, ...pendingDecisions];
  };
  return { files, field, valuesOf, pending };
}

describe("who files (irs-8865-inst-2025::sec::acquisitions-dispositions-and::b01)", () => {
  it("a Category 4 filer files from the facts, with no decision", () => {
    const run = evaluate(base.facts);
    expect(run.files(FORM)).toBe(true);
    expect(run.field("0.part1.row_1_col_c")).toMatchObject({ ok: true, value: 98995 });
    expect(run.pending()).toEqual([]);
  });

  it("with no partnership fact it does not file and asks nothing", () => {
    const run = evaluate(otherFacts);
    expect(run.files(FORM)).toBe(false);
    expect(run.pending()).not.toContain(SCHEDULE_P_KEY);
  });

  it("a filer who is not Category 4 does not file", () => {
    const run = evaluate([...otherFacts, partnership({ section6046AEvent: undefined })]);
    expect(run.files(FORM)).toBe(false);
  });

  it("the Partner A example: a 15% interest for a contribution reported under Category 3 files no Schedule P (exceptions-to-filing::b06, ::b07)", () => {
    const partnerA = partnership({
      contribution: { percentAfter: 15, valueInDollars: 40000, cashOnly: false },
      section6046AEvent: { byContribution: true },
    });
    const run = evaluate([...otherFacts, partnerA]);
    expect(run.files("form-8865")).toBe(true);
    expect(run.files(FORM)).toBe(false);
  });

  it("an acquisition by contribution that is not a Category 3 transfer still files", () => {
    const small = partnership({
      contribution: { percentAfter: 9, valueInDollars: 40000, cashOnly: false },
      section6046AEvent: { byContribution: true },
    });
    expect(evaluate([...otherFacts, small, schedulePRow]).files(FORM)).toBe(true);
  });

  it("the explicit decision wins over the facts", () => {
    expect(evaluate(base.facts, [...base.decisions, decided(false)]).files(FORM)).toBe(false);
  });

  it("filed by decision with no Category 4 partnership, every field is unsupported", () => {
    const run = evaluate(otherFacts, [...base.decisions, decided(true)]);
    expect(run.files(FORM)).toBe(true);
    expect(run.field("0.header.3_foreign_partnership_name")).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });
});

describe("the Schedule P fact", () => {
  it("not recorded: the header prints, the rows are blank, and the fact is a missing input", () => {
    const run = evaluate(withoutScheduleP);
    expect(run.files(FORM)).toBe(true);
    expect(run.field("0.header.3_foreign_partnership_name")).toMatchObject({
      ok: true,
      value: "Corticeira Vale Alto Lda",
    });
    expect(run.field("0.part1.row_1_col_c")?.ok).toBe(false);
    expect(run.field("0.part1.row_1_col_c")).not.toMatchObject({ unsupported: true });
    expect(run.pending()).toContain(SCHEDULE_P_KEY);
  });

  it("malformed: every field of the copy is unsupported", () => {
    const broken = scheduleP({ acquisitions: [{ date: "02/10/2025" }] });
    const run = evaluate([...withoutScheduleP, broken]);
    expect(run.field("0.header.1_filer_name")).toMatchObject({ ok: false, unsupported: true });
  });

  it("for a partnership whose filer is not Category 4, a gap copy names the disagreement", () => {
    const run = evaluate([
      ...otherFacts,
      partnership({ section6046AEvent: undefined }),
      schedulePRow,
    ]);
    expect(run.files(FORM)).toBe(true);
    const result = run.field("0.part1.row_1_col_a");
    expect(result).toMatchObject({ ok: false, unsupported: true });
  });

  it("with no partnership fact, a gap copy names the missing fact", () => {
    const run = evaluate([...otherFacts, schedulePRow]);
    expect(run.files(FORM)).toBe(true);
    expect(run.field("0.header.3_foreign_partnership_name")).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });

  it("four acquisitions print two rows and name the gap on the third", () => {
    const rows = schedulePValue.acquisitions!;
    const run = evaluate([
      ...withoutScheduleP,
      scheduleP({ ...schedulePValue, acquisitions: [...rows, rows[0]] }),
    ]);
    expect(run.field("0.part1.row_2_col_c")).toMatchObject({ ok: true, value: 150000 });
    expect(run.field("0.part1.row_3_col_c")).toMatchObject({ ok: false, unsupported: true });
    expect(run.field("0.part2.row_3_col_c")).toMatchObject({ ok: true, value: 142500 });
  });
});

describe("header (acquisitions-dispositions-and::b01; identifying-numbers-and-addresses::b01)", () => {
  it("the filer, the partnership and its numbers come from the return and the Form 8865 fact", () => {
    const run = evaluate([...otherFacts, partnership({ owner: "taxpayer" }), schedulePRow]);
    expect(run.field("0.header.1_filer_name")).toMatchObject({
      ok: true,
      value: "Amico Ferrandell",
    });
    expect(run.field("0.header.2_filer_identification_number")).toMatchObject({ ok: true });
    expect(run.field("0.header.4_foreign_partnership_ein")).toMatchObject({
      ok: true,
      value: "00-0006051",
    });
    expect(run.field("0.header.5_reference_id_number")).toMatchObject({
      ok: true,
      value: "CORTICEIRAVALEALTO2021",
    });
  });

  it("a spouse's interest is excluded on a non-joint return and names the spouse on a joint return (8865-F18)", () => {
    const singleRun = evaluate([...otherFacts, partnership({ owner: "spouse" }), schedulePRow]);
    expect(singleRun.files(FORM)).toBe(false);

    const jointFacts: TaxFactRow[] = [
      ...otherFacts,
      partnership({ owner: "spouse" }),
      schedulePRow,
      {
        ...partnershipRow,
        id: "f-spouse-first",
        category: "identity",
        key: "identity.spouse.name.first",
        value: "Lucia",
      },
      {
        ...partnershipRow,
        id: "f-spouse-last",
        category: "identity",
        key: "identity.spouse.name.last",
        value: "Ferrandell",
      },
    ];
    const jointDecisions: AIDecisionRow[] = base.decisions.map((decision) =>
      decision.decisionKey === "decisions.scope.filing_status"
        ? { ...decision, decision: "married_filing_jointly" }
        : decision,
    );
    const jointRun = evaluate(jointFacts, jointDecisions);
    expect(jointRun.files(FORM)).toBe(true);
    expect(jointRun.field("0.header.1_filer_name")).toMatchObject({
      ok: true,
      value: "Lucia Ferrandell",
    });
  });

  it("allows proportional-interest acquisitions without from, non-withdrawal decreases without to, and guards 10%-crossing Part III changes (8865-schedule-p-F2)", () => {
    const proportional = scheduleP({
      acquisitions: [
        {
          date: "03/15/2025",
          fairMarketValue: 120000,
          basis: 100000,
          percentBefore: 8,
          percentAfter: 15,
        },
      ],
      dispositions: [
        {
          date: "07/15/2025",
          fairMarketValue: 90000,
          basis: 80000,
          percentBefore: 15,
          percentAfter: 8,
          section751Statement: false,
        },
      ],
      changes: [
        {
          description: "Other partner withdrew",
          date: "08/15/2025",
          fairMarketValue: 120000,
          basis: 100000,
          percentBefore: 8,
          percentAfter: 15,
        },
      ],
    });
    const run = evaluate([...withoutScheduleP, proportional]);
    expect(run.field("0.part1.row_1_col_c")).toMatchObject({ ok: true, value: 120000 });
    expect(run.field("0.part1.row_1_col_a")?.ok).toBe(false);
    expect(run.field("0.part1.row_1_col_a")).not.toMatchObject({ unsupported: true });
    expect(run.field("0.part2.row_1_col_c")).toMatchObject({ ok: true, value: 90000 });
    expect(run.field("0.part2.row_1_col_a")?.ok).toBe(false);
    expect(run.field("0.part2.row_1_col_a")).not.toMatchObject({ unsupported: true });
    expect(run.field("0.part3.row_1_col_a")).toMatchObject({ ok: false, unsupported: true });
    expect(run.field("0.part3.row_1_col_c")).toMatchObject({ ok: false, unsupported: true });
  });
});

describe("copies (who-must-file::b01)", () => {
  it("one copy for each Category 4 partnership, in the order recorded", () => {
    const facts = [
      ...base.facts,
      partnership({ name: "Lagoa Salinas Lda" }, "lagoa"),
      scheduleP(schedulePValue, "lagoa"),
    ];
    const info = resolve8865SchedulePInfo(makeResolverInputs({ facts, decisions: base.decisions }));
    expect(form8865SchedulePSpec.copies?.count(info)).toBe(2);
    expect(form8865SchedulePSpec.copies?.select(info, 1)?.form8865SchedulePCopyIndex).toBe(1);
    const names = info.form8865SchedulePCopies?.map((copy) =>
      "partnership" in copy ? copy.partnership.name : "",
    );
    expect(names).toEqual(["Corticeira Vale Alto Lda", "Lagoa Salinas Lda"]);
  });
});

describe("nothing reaches another form", () => {
  it("Form 1040 and Form 8865 are the same with and without the Schedule P fact", () => {
    const withIt = evaluate(base.facts);
    const without = evaluate(withoutScheduleP);
    expect(without.valuesOf("form-1040")).toEqual(withIt.valuesOf("form-1040"));
    expect(without.valuesOf("form-8865")).toEqual(withIt.valuesOf("form-8865"));
  });

  it("with no foreign facts, Form 1040 is the same and Schedule P does not file", () => {
    const run = evaluate(otherFacts);
    expect(run.valuesOf("form-1040")).toEqual(evaluate(base.facts).valuesOf("form-1040"));
    expect(run.files(FORM)).toBe(false);
  });
});
