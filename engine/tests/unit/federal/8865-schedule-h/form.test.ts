/*
 * Schedule H (Form 8865) on a whole return: who files, the header, the rows
 * that move to Part VI, the copies, and that a return with no Schedule H fact
 * is unchanged. The synthetic bruan scenario is the base.
 */

import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  isBusinessPropertySaleFactKey,
  makeBusinessPropertySaleFactKey,
  makeForeignPartnershipFactKey,
  makeForeignPartnershipScheduleGKey,
  makeForeignPartnershipScheduleHKey,
  makeForeignPartnershipStatementsKey,
  type BusinessPropertySaleFactValue,
  type ForeignPartnershipFactValue,
  type ForeignPartnershipScheduleGFactValue,
  type ForeignPartnershipScheduleHFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { halvrenEvents } from "../../../scenarios/synthetic/bruan/events.js";
import { HALVREN_SLUG } from "../../../scenarios/synthetic/bruan/facts.js";
import { bruanScenario as base } from "../../../scenarios/synthetic/bruan/index.js";
import { halvrenScheduleG } from "../../../scenarios/synthetic/bruan/scheduleG.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report. */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const FORM = "form-8865-schedule-h";
const DECISION = "decisions.scope.must_file_8865_schedule_h";
const SCHEDULE_KEY = makeForeignPartnershipScheduleHKey(HALVREN_SLUG);
const PARTNERSHIP_KEY = makeForeignPartnershipFactKey(HALVREN_SLUG);
const SCHEDULE_G_KEY = makeForeignPartnershipScheduleGKey(HALVREN_SLUG);
/* Form 8865's Schedules L and M-2 wait on purpose for the books (bruan's README): its only pending input. */
const BOOKS_WAIT = [makeForeignPartnershipStatementsKey(HALVREN_SLUG)];
const otherFacts = base.facts.filter((fact) => fact.key !== SCHEDULE_KEY);
const template = base.facts.find((fact) => fact.key === SCHEDULE_KEY)!;

const scheduleH = (value: unknown, slug = HALVREN_SLUG): TaxFactRow => ({
  ...template,
  id: `f-${slug}-h`,
  key: makeForeignPartnershipScheduleHKey(slug),
  value,
});

const withDecision = (value: unknown): AIDecisionRow[] => [
  ...base.decisions,
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key: DECISION,
    decision: value,
    rationale: "test",
  }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-h-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId = FORM) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string) =>
    result.forms.get(FORM)?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const valuesOf = (formId: string) =>
    new Map(
      (result.forms.get(formId)?.fields ?? []).map((each) => [
        each.fieldId,
        each.result.ok ? each.result.value : "gap",
      ]),
    );
  return { result, files, field, value, valuesOf, pending: pendingInputs(result).pendingFacts };
}

const withEvents = (value: Partial<ForeignPartnershipScheduleHFactValue>) =>
  evaluate([...otherFacts, scheduleH({ ...halvrenEvents, ...value })]);

const scheduleGNoEvents: ForeignPartnershipScheduleGFactValue = {
  ...halvrenScheduleG,
  properties: halvrenScheduleG.properties.map((property) => ({
    ...property,
    events: undefined,
    interestDisposedPercent: undefined,
  })),
};
const noEventFacts = otherFacts.map((fact) =>
  fact.key === SCHEDULE_G_KEY ? { ...fact, value: scheduleGNoEvents } : fact,
);

describe("Schedule H who files", () => {
  it("a Schedule H fact with an event files the form", () => {
    expect(evaluate(base.facts).files()).toBe(true);
  });

  it("no Schedule H fact and no Schedule G events: the form does not file", () => {
    expect(evaluate(noEventFacts).files()).toBe(false);
  });

  it("a fact that states no event and no Schedule G events files no form", () => {
    expect(
      evaluate([...noEventFacts, scheduleH({ supplementalInformation: ["Note"] })]).files(),
    ).toBe(false);
  });

  it("Schedule G checked column 7 events without a schedule_h fact trigger Schedule H and wait on it (8865-schedule-h-F2)", () => {
    const run = evaluate(otherFacts);
    expect(run.files()).toBe(true);
    expect(run.pending).toContain(SCHEDULE_KEY);
  });

  it("omitting a Schedule H part checked on Schedule G lists schedule_h as missing (8865-schedule-h-F2)", () => {
    const run = withEvents({ terminationEvents: [] });
    expect(run.files()).toBe(true);
    expect(run.pending).toContain(SCHEDULE_KEY);
  });

  it("excludes a spouse-owned foreign partnership on a non-joint return (8865-F18)", () => {
    const spouseFacts = base.facts.map((fact) =>
      fact.key === PARTNERSHIP_KEY
        ? { ...fact, value: { ...(fact.value as ForeignPartnershipFactValue), owner: "spouse" } }
        : fact,
    );
    expect(evaluate(spouseFacts).files()).toBe(false);
  });

  it("the decision wins both ways; with no event to print, every field is a gap", () => {
    expect(evaluate(base.facts, withDecision(false)).files()).toBe(false);
    const on = evaluate(noEventFacts, withDecision(true));
    expect(on.files()).toBe(true);
    expect(on.field("0.header.name_of_filer")).toMatchObject({ ok: false, unsupported: true });
  });

  it("a fact with a malformed event files, and every field is a gap", () => {
    const run = evaluate([
      ...otherFacts,
      scheduleH({
        terminationEvents: [
          { property: "optical-sensor-patent", description: "Sale", date: "2025-02-20" },
        ],
      }),
    ]);
    expect(run.files()).toBe(true);
    expect(run.field("0.part2.row_1_col_b")).toMatchObject({ ok: false, unsupported: true });
  });

  it("with no partnership fact, the header waits and the partnership is listed", () => {
    const run = evaluate(base.facts.filter((fact) => fact.key !== PARTNERSHIP_KEY));
    expect(run.files()).toBe(true);
    expect(run.pending).toContain(PARTNERSHIP_KEY);
    expect(run.value("0.header.partnership_name")).toBeUndefined();
    expect(run.value("0.part1.row_1_col_d")).toBe(412350);
  });

  it("the bruan return lists nothing as missing but Form 8865's books", () => {
    expect(evaluate(base.facts).pending).toEqual(BOOKS_WAIT);
  });
});

/* Bruan's return with his Schedule G fact replaced (undefined: removed). */
function withScheduleG(value: ForeignPartnershipScheduleGFactValue | undefined) {
  const others = base.facts.filter((fact) => fact.key !== SCHEDULE_G_KEY);
  const scheduleG = base.facts.find((fact) => fact.key === SCHEDULE_G_KEY)!;
  return evaluate(value === undefined ? others : [...others, { ...scheduleG, value }]);
}

const GAP = { ok: false, unsupported: true };

const withoutSales = (facts: TaxFactRow[]): TaxFactRow[] =>
  facts.filter((fact) => !isBusinessPropertySaleFactKey(fact.key));

describe("Column (a) from Schedule G (schedule-h-form-8865-acceleration::b01)", () => {
  it("each event's property prints its Schedule G line, a line of the attached statement too", () => {
    const run = evaluate(base.facts);
    expect(run.value("0.part1.row_1_col_a")).toBe("2");
    expect(run.value("0.part3.row_3_col_a")).toBe("13");
    expect(run.value("0.part5.row_3_col_a")).toBe("16");
    expect(run.value("0.part6.row_1_supplemental_information")).toContain(
      "Schedule G, Part I, line 6 $108,000",
    );
  });

  it("Schedule G's order decides the line: a property that rises in value moves up", () => {
    const properties = halvrenScheduleG.properties.map((each) =>
      each.id === "lens-tinting-patent" ? { ...each, fairMarketValue: 2000000 } : each,
    );
    const run = withScheduleG({ ...halvrenScheduleG, properties });
    expect(run.value("0.part5.row_3_col_a")).toBe("1");
    expect(run.value("0.part1.row_1_col_a")).toBe("3");
    expect(run.value("0.part6.row_1_supplemental_information")).toContain(
      "Schedule G, Part I, line 2 $810,000",
    );
  });

  it("an event that names no Schedule G property is a gap in every column of its row", () => {
    const [first, ...rest] = halvrenEvents.terminationEvents ?? [];
    const run = withEvents({ terminationEvents: [{ ...first!, property: "unknown" }, ...rest] });
    expect(run.field("0.part2.row_1_col_a")).toMatchObject(GAP);
    expect(run.field("0.part2.row_1_col_b")).toMatchObject(GAP);
    expect(run.field("0.part2.row_1_col_c")).toMatchObject(GAP);
    expect(run.value("0.part2.row_2_col_a")).toBe("9");
    expect(run.pending).toEqual(BOOKS_WAIT);
  });

  it("a row past the third with an unknown property is a gap in Part VI", () => {
    const fourth = {
      ...halvrenEvents.accelerationEvents![0]!,
      property: "unknown",
      date: "2025-12-30",
    };
    const run = withEvents({
      accelerationEvents: [...(halvrenEvents.accelerationEvents ?? []), fourth],
      partialInterestDispositions: [],
    });
    expect(run.value("0.part1.row_3_col_a")).toBe("5");
    expect(run.field("0.part6.row_1_supplemental_information")).toMatchObject(GAP);
  });

  it("a Part IV property that Schedule G does not list makes the row and its supporting schedule gaps", () => {
    const [first, ...rest] = halvrenEvents.partialInterestDispositions ?? [];
    const unknown = {
      ...first!,
      properties: [{ property: "unknown", remainingBuiltInGain: 1000 }],
    };
    const run = withEvents({ partialInterestDispositions: [unknown, ...rest] });
    expect(run.field("0.part4.row_1_col_e")).toMatchObject(GAP);
    expect(run.field("0.part6.row_1_supplemental_information")).toMatchObject(GAP);
    expect(run.value("0.part4.row_2_col_e")).toBe(1191435);
  });

  it("with no Schedule G fact, column (a) and the entries that name a line wait, and the fact is listed", () => {
    const run = withScheduleG(undefined);
    expect(run.pending).toContain(SCHEDULE_G_KEY);
    expect(run.value("0.part1.row_1_col_a")).toBeUndefined();
    expect(run.value("0.part1.row_1_col_d")).toBe(412350);
    expect(run.value("0.part6.row_1_supplemental_information")).toBeUndefined();
  });

  it("a Schedule G fact that lacks an answer waits the same way", () => {
    const { treatyWaiverFiled: _, ...incomplete } = halvrenScheduleG;
    const run = withScheduleG(incomplete as ForeignPartnershipScheduleGFactValue);
    expect(run.pending).toContain(SCHEDULE_G_KEY);
    expect(run.value("0.part5.row_1_col_a")).toBeUndefined();
  });
});

describe("Schedule H header", () => {
  it("the filer, the partnership's fact, and both filing-year boxes", () => {
    const run = evaluate(base.facts);
    expect(run.value("0.header.name_of_filer")).toBe("Bruan Vessant");
    expect(run.value("0.header.filer_identifying_number")).toBe("400008873");
    expect(run.value("0.header.partnership_name")).toBe("Halvren Optics KG");
    expect(run.value("0.header.partnership_ein")).toBe("00-0008875");
    expect(run.value("0.header.reference_id_number")).toBe("HALVREN2023");
    expect(run.value("0.header.successor_partnership")).toBe(true);
    expect(run.value("0.header.successor_us_transferor")).toBeUndefined();
    expect(run.value("0.header.filing_year_tax_year_of_contribution")).toBe(true);
    expect(run.value("0.header.filing_year_annual_reporting")).toBe(true);
    expect(run.value("0.header.us_transferor_name")).toBe("Bruan Vessant");
  });

  it("a partnership treated as the U.S. transferor names it", () => {
    const run = withEvents({ treatedAsTransferor: "Vessant Holdings LP" });
    expect(run.value("0.header.us_transferor_name")).toBe("Vessant Holdings LP");
  });
});

describe("Schedule H rows", () => {
  it("rows print in date order", () => {
    const run = withEvents({
      terminationEvents: [...(halvrenEvents.terminationEvents ?? [])].reverse(),
    });
    expect(run.value("0.part2.row_1_col_c")).toBe("02/20/2025");
    expect(run.value("0.part2.row_3_col_c")).toBe("11/03/2025");
  });

  it("a fourth acceleration event goes to Part VI with its part, row and columns", () => {
    const fourth = {
      property: "halvren-trademark",
      description: "Deemed acceleration of the trademark",
      date: "2025-12-15",
      kind: "deemed" as const,
      remainingBuiltInGain: 64000,
    };
    const run = withEvents({
      accelerationEvents: [...(halvrenEvents.accelerationEvents ?? []), fourth],
      partialInterestDispositions: [],
    });
    expect(run.value("0.part1.row_3_col_a")).toBe("5");
    expect(run.value("0.part6.row_1_supplemental_information")).toBe(
      "Part I, row 4: (a) 7; (b) Deemed acceleration of the trademark (Regs. sec. 1.721(c)-4(b)(4)); " +
        "(c) 12/15/2025; (d) $64,000; (e) $64,000; (f) not a partial acceleration event",
    );
  });

  it("more Part VI entries than its three rows: the last row is a gap", () => {
    const run = withEvents({ supplementalInformation: ["One more note."] });
    expect(run.value("0.part6.row_1_supplemental_information")).toContain("Part IV, row 1");
    expect(run.field("0.part6.row_3_supplemental_information")).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });

  it("stated information fills Part VI after the engine's entries", () => {
    const run = withEvents({
      partialInterestDispositions: [],
      supplementalInformation: ["Waiver attached."],
    });
    expect(run.value("0.part6.row_1_supplemental_information")).toBe("Waiver attached.");
    expect(run.value("0.part4.row_1_col_e")).toBeUndefined();
  });
});

describe("Schedule H recognized gain reaches Form 1040 through its sale (8865-schedule-h-F1)", () => {
  const line9Of = (run: ReturnType<typeof evaluate>) =>
    run.result.forms.get("form-1040")?.fields.find((each) => each.fieldId === "form-1040.line.9")
      ?.result;

  it("a gain that names no sale makes Schedule H ask for the link and Form 1040 line 9 wait", () => {
    /* bruan names a sale on each event and states the sales; this taxpayer has neither. */
    const unlinkedEvents: ForeignPartnershipScheduleHFactValue = {
      ...halvrenEvents,
      accelerationEvents: halvrenEvents.accelerationEvents?.map((event) => ({
        ...event,
        reportedOnSaleKey: undefined,
      })),
      section367Transfers: halvrenEvents.section367Transfers?.map((transfer) => ({
        ...transfer,
        reportedOnSaleKey: undefined,
      })),
    };
    const run = evaluate([...withoutSales(otherFacts), scheduleH(unlinkedEvents)]);
    expect(run.result.forms.get(FORM)?.missingInputs).toContain(SCHEDULE_KEY);
    const line9 = line9Of(run);
    expect(line9?.ok).toBe(false);
    expect(line9).not.toMatchObject({ unsupported: true });
    // Schedule H still prints its events: the link changes no line of it.
    expect(run.valuesOf(FORM)).toEqual(evaluate(base.facts).valuesOf(FORM));
    // Other unrelated forms keep their values.
    const without = evaluate(withoutSales(noEventFacts));
    for (const formId of ["form-8865", "schedule-2", "form-8959"]) {
      expect(run.valuesOf(formId)).toEqual(without.valuesOf(formId));
    }
  });

  it("a gain that names a sale not on the return waits on that sale's fact", () => {
    // bruan's events name their Form 4797 sales; without the sale facts, each named key is asked for.
    const run = evaluate(withoutSales(base.facts));
    const missing = run.result.forms.get(FORM)?.missingInputs ?? [];
    const named = [
      ...(halvrenEvents.accelerationEvents ?? []).map((event) => event.reportedOnSaleKey),
      ...(halvrenEvents.section367Transfers ?? []).map((transfer) => transfer.reportedOnSaleKey),
    ];
    for (const key of named) expect(missing).toContain(key);
    expect(missing).not.toContain(SCHEDULE_KEY);
    expect(line9Of(run)?.ok).toBe(false);
  });

  it("linking every positive recognized gain event to a recorded sale fact lets line 9 compute", () => {
    const saleKey = makeBusinessPropertySaleFactKey("halvren-721c-gain");
    const saleFact: TaxFactRow = {
      ...template,
      id: "f-halvren-sale",
      category: "other",
      key: saleKey,
      value: {
        description: "Section 721(c) recognized gain",
        kind: "ordinary",
        dateAcquired: "2023-02-14",
        dateSold: "2025-06-30",
        grossSalesPrice: 685264,
        costOrOtherBasis: 0,
      } satisfies BusinessPropertySaleFactValue,
    };
    const linkedEvents: ForeignPartnershipScheduleHFactValue = {
      ...halvrenEvents,
      accelerationEvents: halvrenEvents.accelerationEvents?.map((event) => ({
        ...event,
        reportedOnSaleKey: saleKey,
      })),
      section367Transfers: halvrenEvents.section367Transfers?.map((transfer) => ({
        ...transfer,
        reportedOnSaleKey: saleKey,
      })),
    };
    const run = evaluate([...otherFacts, scheduleH(linkedEvents), saleFact]);
    expect(run.result.forms.get(FORM)?.missingInputs ?? []).not.toContain(saleKey);
    expect(line9Of(run)).toMatchObject({ ok: true });
  });
});

describe("Schedule H copies", () => {
  const spec = getFormSpec(FORM);
  let catalog: Catalog;

  beforeAll(async () => {
    spec.register?.();
    catalog = await loadFromFixtures([catalogPath(spec)]);
  });

  function copies(facts: TaxFactRow[]) {
    const filingInfo = resolveFilingInfo({
      facts: facts.map(({ key, value, category }) => ({ key, value, category })),
      decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    });
    const count = spec.copies?.count(filingInfo) ?? 1;
    return Array.from({ length: count }, (_, index) => {
      const form = evaluateForm(
        spec.formId,
        {
          taxYear: base.taxYear,
          facts: makeFactsView(facts),
          decisions: makeDecisionsView(base.decisions),
          filingInfo: spec.copies?.select(filingInfo, index),
        },
        catalog,
      );
      return new Map(
        form.fields.map((each) => [
          each.fieldId.slice(FORM.length + 1),
          each.result.ok ? each.result.value : undefined,
        ]),
      );
    });
  }

  it("one copy for each partnership with an event, in the order recorded", () => {
    const second = scheduleH(
      {
        terminationEvents: [
          {
            property: "sale-property",
            description: "Sale",
            date: "2025-03-01",
            paragraph: "(b)(6)",
          },
        ],
      },
      "other",
    );
    const forms = copies([...base.facts, second]);
    expect(forms).toHaveLength(2);
    expect(forms[0]?.get("0.part1.row_1_col_d")).toBe(412350);
    expect(forms[1]?.get("0.part2.row_1_col_b")).toBe("Sale (Regs. sec. 1.721(c)-5(b)(6))");
    expect(forms[1]?.get("0.part1.row_1_col_d")).toBeUndefined();
  });
});
