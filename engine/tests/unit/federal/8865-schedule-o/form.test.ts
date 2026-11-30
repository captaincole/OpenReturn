/*
 * Schedule O (Form 8865) on a whole return: who files, one copy per
 * partnership, the missing inputs, the gaps, the fields of the catalog, and
 * that a return with no Schedule O fact is unchanged. The synthetic temaile
 * scenario is the base.
 */

import { readFileSync } from "node:fs";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  makeForeignPartnershipFactKey,
  makeForeignPartnershipTransferKey,
  type ForeignPartnershipFactValue,
  type ForeignPartnershipTransferFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { CONTENT_FIELDS, HEADER_FIELDS } from "../../../../src/federal/8865-schedule-o/fields.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { bryneScenario } from "../../../scenarios/synthetic/bryne/index.js";
import { temaileScenario as base } from "../../../scenarios/synthetic/temaile/index.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report. */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const FORM = "form-8865-schedule-o";
const DECISION = "decisions.scope.must_file_8865_schedule_o";
const PARTNERSHIP_KEY = makeForeignPartnershipFactKey("aldenmoor");
const TRANSFER_KEY = makeForeignPartnershipTransferKey("aldenmoor");
const partnershipRow = base.facts.find((fact) => fact.key === PARTNERSHIP_KEY)!;
const transferRow = base.facts.find((fact) => fact.key === TRANSFER_KEY)!;
const partnershipValue = partnershipRow.value as ForeignPartnershipFactValue;
const transferValue = transferRow.value as ForeignPartnershipTransferFactValue;
const otherFacts = base.facts.filter((fact) => !fact.key.startsWith("foreign_partnership."));
const withoutTransfer = base.facts.filter((fact) => fact.key !== TRANSFER_KEY);

const withPartnership = (value: Partial<ForeignPartnershipFactValue>): TaxFactRow[] =>
  base.facts.map((fact) =>
    fact.key === PARTNERSHIP_KEY ? { ...fact, value: { ...partnershipValue, ...value } } : fact,
  );

const withTransfer = (value: Partial<ForeignPartnershipTransferFactValue>): TaxFactRow[] =>
  base.facts.map((fact) =>
    fact.key === TRANSFER_KEY ? { ...fact, value: { ...transferValue, ...value } } : fact,
  );

const decided = (value: boolean): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key: DECISION,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-o-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  const result_ = (id: string) =>
    form?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const value = (id: string) => {
    const found = result_(id);
    return found?.ok ? found.value : undefined;
  };
  return {
    result,
    form,
    files,
    field: result_,
    value,
    pending: pendingInputs(result).pendingFacts,
  };
}

describe("Schedule O who files (schedule-o-form-8865-transfer-of::b01)", () => {
  it("files for a Category 3 filer, with no decision", () => {
    const run = evaluate(base.facts);
    expect(run.files).toBe(true);
    expect(run.value("0.part1.total_col_c")).toBe(612000);
    expect(run.pending).toEqual([]);
  });

  it("a filer who contributed nothing reportable and disposed of nothing does not file", () => {
    const run = evaluate(
      withPartnership({ contribution: undefined, disposedOfContributedProperty: false }),
    );
    expect(run.files).toBe(false);
  });

  it("a contribution under 10% and $100,000 is not reportable", () => {
    const small = { percentAfter: 5, valueInDollars: 60000, cashOnly: false };
    const run = evaluate(
      withPartnership({ contribution: small, disposedOfContributedProperty: false }),
    );
    expect(run.files).toBe(false);
  });

  it("a decision of false keeps it off the return", () => {
    expect(evaluate(base.facts, [...base.decisions, decided(false)]).files).toBe(false);
  });

  it("the decision with no Category 3 partnership makes every field unsupported", () => {
    const run = evaluate(otherFacts, [...base.decisions, decided(true)]);
    expect(run.files).toBe(true);
    expect(run.form!.fields.every((each) => !each.result.ok && "unsupported" in each.result)).toBe(
      true,
    );
  });

  it("bryne, a Category 3 filer, waits for his Schedule O fact and lists nothing with it", () => {
    const key = makeForeignPartnershipTransferKey("montebrisa");
    const pendingWith = (facts: typeof bryneScenario.facts) =>
      pendingInputs(
        evaluateScenario({
          filing: { id: "bryne", taxYear: bryneScenario.taxYear },
          facts,
          decisions: bryneScenario.decisions,
          authEmail: null,
        }),
      ).pendingFacts;
    expect(pendingWith(bryneScenario.facts.filter((fact) => fact.key !== key))).toContain(key);
    expect(pendingWith(bryneScenario.facts)).toEqual([]);
  });
});

describe("Schedule O waits for its fact", () => {
  it("with no Schedule O fact, the header prints, the rest is blank and the fact is pending", () => {
    const run = evaluate(withoutTransfer);
    expect(run.files).toBe(true);
    expect(run.value("0.header.name_of_foreign_partnership")).toBe("Aldenmoor Optik GmbH & Co. KG");
    expect(run.value("0.header.reference_id_number")).toBe("ALDENMOOR2018");
    expect(run.value("0.part1.total_col_c")).toBeUndefined();
    expect(run.pending).toContain(TRANSFER_KEY);
  });

  it("a row that lacks an answer holds back the content and lists the fact", () => {
    const [first, ...rest] = transferValue.transfers!;
    const run = evaluate(
      withTransfer({ transfers: [{ ...first, fairMarketValue: undefined } as never, ...rest] }),
    );
    expect(run.value("0.part1.row_1_col_c")).toBeUndefined();
    expect(run.pending).toContain(TRANSFER_KEY);
  });
});

describe("Schedule O lines on the return", () => {
  it("line 1a reads item H6; line 1b reads the gain deferral answers", () => {
    const yes = evaluate(
      withPartnership({
        section721cPartnership: true,
        gainDeferral: { contributionThisYear: false, methodAppliedThisYear: false },
      }),
    );
    // A section 721(c) partnership asks which property is section 721(c) property: the content waits.
    expect(yes.value("0.header.1a_section_721c_partnership_yes")).toBeUndefined();
    expect(yes.pending).toContain(TRANSFER_KEY);
    const answered = evaluate([
      ...withPartnership({
        section721cPartnership: true,
        gainDeferral: { contributionThisYear: false, methodAppliedThisYear: false },
      }).filter((fact) => fact.key !== TRANSFER_KEY),
      {
        ...transferRow,
        value: {
          ...transferValue,
          deMinimisException: false,
          transfers: transferValue.transfers!.map((each) => ({
            ...each,
            section721cProperty: each.kind === "intangible_other",
          })),
        },
      },
    ]);
    expect(answered.value("0.header.1a_section_721c_partnership_yes")).toBe(true);
    expect(answered.value("0.header.1b_gain_deferral_method_no")).toBe(true);
    // The patent's $37,000 of built-in gain is recognized under Regulations section 1.721(c)-2(b).
    expect(answered.value("0.part1.row_18_col_g")).toBe(37000);
    expect(answered.value("0.part1.total_col_g")).toBe(77000);
  });

  it("Part II amounts are a gap when the partnership's currency cannot be translated", () => {
    const run = evaluate(
      withPartnership({ taxYear: { begins: "07/01/2024", ends: "06/30/2025" } }),
    );
    expect(run.field("0.part2.row_1_col_e")).toMatchObject({ ok: false, unsupported: true });
    expect(run.value("0.part2.row_1_col_a")).toBe("Surface profiler");
  });

  it("a fifth row of one kind is a gap: the rest goes on an attached statement", () => {
    const tangible = transferValue.transfers!.find((each) => each.description === "CNC grinder")!;
    const many = [1, 2, 3, 4].map((number) => ({ ...tangible, description: `Grinder ${number}` }));
    const run = evaluate(withTransfer({ transfers: [...transferValue.transfers!, ...many] }));
    expect(run.field("0.part1.row_10_col_c")).toMatchObject({ ok: false, unsupported: true });
    expect(run.value("0.part1.row_2_col_c")).toBe(140000);
  });

  it("a section 904(f) gain makes Part III's Yes a gap for its statement, not a supplemental line", () => {
    const run = evaluate(base.facts);
    expect(run.field("0.part3.904f3_gain_recognition_yes")).toMatchObject({
      ok: false,
      unsupported: true,
      reason: expect.stringContaining("row 10, $40,000"),
    });
    expect(run.value("0.part3.904f3_gain_recognition_no")).toBe(false);
    const lines = [1, 2, 3, 4].map((line) => run.value(`0.part1.supplemental_info_line_${line}`));
    expect(lines.some((line) => String(line).includes("Part III"))).toBe(false);
  });

  it("a filer who reports only dispositions answers Part III and line 2 No", () => {
    const run = evaluate(
      withTransfer({ transfers: [], interestsBefore: undefined, interestsAfter: undefined }).map(
        (fact) =>
          fact.key === PARTNERSHIP_KEY
            ? { ...fact, value: { ...partnershipValue, contribution: undefined } }
            : fact,
      ),
    );
    expect(run.files).toBe(true);
    expect(run.pending).toEqual([]);
    expect(run.value("0.part2.row_1_col_e")).toBe(30000);
    expect(run.value("0.part3.904f3_gain_recognition_no")).toBe(true);
    expect(run.value("0.part3.904f3_gain_recognition_yes")).toBe(false);
    expect(run.value("0.header.2_platform_contribution_no")).toBe(true);
    expect(run.value("0.part1.total_col_c")).toBeUndefined();
  });

  it("a spouse's interest names the spouse", () => {
    const run = evaluate(withPartnership({ owner: "spouse" }));
    expect(run.value("0.header.name_of_transferor")).toBeUndefined();
  });
});

describe("Schedule O fields and copies", () => {
  const spec = getFormSpec(FORM);
  let catalog: Catalog;

  beforeAll(async () => {
    spec.register?.();
    catalog = await loadFromFixtures([catalogPath(spec)]);
  });

  it("the header and the content lists hold every catalog field once", () => {
    const raw = JSON.parse(readFileSync(catalogPath(spec), "utf8")) as {
      fields: Array<{ fieldId: string }>;
    };
    const catalogIds = raw.fields.map((each) => each.fieldId.replace(`${FORM}.`, "")).sort();
    expect([...HEADER_FIELDS, ...CONTENT_FIELDS].sort()).toEqual(catalogIds);
  });

  it("one copy for each partnership with a Category 3 filer, in the order recorded", () => {
    const second: TaxFactRow[] = [
      {
        ...partnershipRow,
        id: "f-second",
        key: makeForeignPartnershipFactKey("second"),
        value: { ...partnershipValue, name: "Second Partners KG" },
      },
      { ...transferRow, id: "f-second-o", key: makeForeignPartnershipTransferKey("second") },
    ];
    const facts = [...base.facts, ...second];
    const filingInfo = resolveFilingInfo({
      facts: facts.map(({ key, value, category }) => ({ key, value, category })),
      decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    });
    const count = spec.copies?.count(filingInfo) ?? 1;
    const names = Array.from({ length: count }, (_, index) => {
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
      const name = form.fields.find((each) =>
        each.fieldId.endsWith("name_of_foreign_partnership"),
      )?.result;
      return name?.ok ? name.value : undefined;
    });
    expect(names).toEqual(["Aldenmoor Optik GmbH & Co. KG", "Second Partners KG"]);
  });
});

describe("Schedule O changes nothing else", () => {
  it("removing the Schedule O fact leaves every other form's values as they were", () => {
    const withIt = evaluate(base.facts).result;
    const without = evaluate(withoutTransfer).result;
    for (const [formId, form] of without.forms) {
      if (formId === FORM) continue;
      expect(withIt.forms.get(formId)?.fields.map((each) => each.result)).toEqual(
        form.fields.map((each) => each.result),
      );
    }
  });
});
