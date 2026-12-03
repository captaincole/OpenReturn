/*
 * Schedule CA (540) line 8z column C adds back a federal treaty exemption:
 * "If a tax treaty exemption is claimed on federal Schedule 1 (Form 1040) ...
 * line 8z, enter that amount on Schedule CA (540), Part I ... line 8z, column C
 * as a positive number" (ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-12::b04).
 * The base is the synthetic irella return moved to California: $31,400 of
 * wages and a $5,000 treaty exemption (-5,000 on Schedule 1 line 8z, marked
 * treatyExempt). An item below 0 with no mark is not added back.
 */

import { beforeEach, describe, expect, it } from "vitest";
import {
  OTHER_INCOME_KEYS,
  readOtherIncomeItems,
  type OtherIncomeItem,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { treatyExemptionAddBack } from "../../../../../src/state/ca/schedule-ca/treatyExemption.js";
import { decisionRow, identityFact } from "../../../../helpers/fixtureBuilders.js";
import { irellaScenario as base } from "../../../../scenarios/synthetic/irella/index.js";

/* Each case evaluates a whole return synchronously; yield so the worker can report. */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const decisions = [
  ...base.decisions.filter(
    (row) =>
      row.decisionKey !== "decisions.scope.must_file_ca_540" &&
      row.decisionKey !== "decisions.scope.ca_residency",
  ),
  ...[
    ["decisions.scope.must_file_ca_540", true],
    ["decisions.scope.ca_residency", "full_year"],
  ].map(([key, decision]) =>
    decisionRow({
      userId: base.userId,
      taxYear: base.taxYear,
      key: key as string,
      decision,
      rationale: "test",
    }),
  ),
];

/* irella's line 8z items, each treaty exemption with the California answer (schedule-ca-F29). */
const withCaliforniaAnswer = (value: unknown, californiaExempt: boolean | undefined) =>
  (value as OtherIncomeItem[]).map((item) =>
    item.treatyExempt === true && californiaExempt !== undefined
      ? { ...item, californiaExempt }
      : item,
  );

const inCalifornia = (californiaExempt: boolean | undefined) =>
  base.facts.map((row) => {
    if (row.key.endsWith("address.state")) {
      return identityFact({
        userId: base.userId,
        taxYear: base.taxYear,
        suffix: "address.state",
        value: "CA",
      });
    }
    return row.key === OTHER_INCOME_KEYS.otherItems
      ? { ...row, value: withCaliforniaAnswer(row.value, californiaExempt) }
      : row;
  });

const californiaFacts = inCalifornia(false);

const withLine8z = (items: OtherIncomeItem[]): TaxFactRow[] =>
  californiaFacts.map((row) =>
    row.key === OTHER_INCOME_KEYS.otherItems
      ? { ...row, value: withCaliforniaAnswer(items, false) }
      : row,
  );

function fields(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "treaty-ca", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const read = (formId: string, fieldId: string) =>
    result.forms.get(formId)?.fields.find((field) => field.fieldId === `${formId}.${fieldId}`)
      ?.result;
  const pending = pendingInputs(result).pendingFacts;
  return { read, pending };
}

describe("Schedule CA (540) line 8z column C: a treaty exemption", () => {
  it("adds the exemption back, so California AGI keeps the exempt wages", () => {
    const { read } = fields(californiaFacts);
    expect(read("schedule-ca", "1.line.b8z_federal")).toMatchObject({ ok: true, value: -5000 });
    expect(read("schedule-ca", "1.line.b8z_additions")).toMatchObject({ ok: true, value: 5000 });
    expect(read("schedule-ca", "2.line.b9a_additions")).toMatchObject({ ok: true, value: 5000 });
    expect(read("schedule-ca", "3.line.c27_additions")).toMatchObject({ ok: true, value: 5000 });
    expect(read("form-540", "line.13_federal_agi")).toMatchObject({ ok: true, value: 26400 });
    expect(read("form-540", "line.16_ca_adjustments_additions")).toMatchObject({
      ok: true,
      value: 5000,
    });
    expect(read("form-540", "line.17_ca_agi")).toMatchObject({ ok: true, value: 31400 });
    expect(read("form-540", "line.19_taxable_income")).toMatchObject({ ok: true, value: 25694 });
  });

  it("another line 8z item next to the exemption: column C is a gap", () => {
    const { read } = fields(
      withLine8z([
        { description: "Exempt income, treaty", amount: -5000, treatyExempt: true },
        { description: "Prize from a contest", amount: 700 },
      ]),
    );
    const columnC = read("schedule-ca", "1.line.b8z_additions");
    expect(columnC).toMatchObject({ ok: false, unsupported: true });
    expect(JSON.stringify(columnC)).toContain("treaty exemption");
  });

  it("an unmarked item below 0 is not added back: column C and line 9a column C are gaps", () => {
    const unmarked = [{ description: "Excluded payments", amount: -5000 }];
    expect(treatyExemptionAddBack({ otherIncomeItems: unmarked })).toBe(undefined);
    const { read } = fields(withLine8z(unmarked));
    expect(read("schedule-ca", "1.line.b8z_federal")).toMatchObject({ ok: true, value: -5000 });
    for (const fieldId of ["1.line.b8z_additions", "2.line.b9a_additions"]) {
      const gap = read("schedule-ca", fieldId);
      expect(gap).toMatchObject({ ok: false, unsupported: true });
      expect(JSON.stringify(gap)).toContain("not marked as a treaty exemption");
    }
    expect(read("form-540", "line.16_ca_adjustments_additions")).not.toMatchObject({
      ok: true,
      value: 5000,
    });
  });

  it("a marked item next to an unmarked item below 0: column C is a gap", () => {
    const items = [
      { description: "Exempt income, treaty", amount: -5000, treatyExempt: true as const },
      { description: "Excluded payments", amount: -800 },
    ];
    expect(treatyExemptionAddBack({ otherIncomeItems: items })).toBe(5000);
    const columnC = fields(withLine8z(items)).read("schedule-ca", "1.line.b8z_additions");
    expect(columnC).toMatchObject({ ok: false, unsupported: true });
    expect(JSON.stringify(columnC)).toContain("not marked as a treaty exemption");
  });

  it("a marked item above 0: column C is a gap, not an add-back", () => {
    const items = [
      { description: "Exempt income, treaty", amount: 5000, treatyExempt: true as const },
    ];
    expect(treatyExemptionAddBack({ otherIncomeItems: items })).toBe(undefined);
    const columnC = fields(withLine8z(items)).read("schedule-ca", "1.line.b8z_additions");
    expect(columnC).toMatchObject({ ok: false, unsupported: true });
    expect(JSON.stringify(columnC)).toContain("amount above 0");
  });

  it("no item below 0: the add-back is absent and column C keeps its earlier rule", () => {
    expect(treatyExemptionAddBack({ otherIncomeItems: [{ description: "x", amount: 700 }] })).toBe(
      undefined,
    );
    expect(treatyExemptionAddBack({ otherIncomeItems: undefined })).toBe(undefined);
    const { read } = fields(withLine8z([{ description: "Prize from a contest", amount: 700 }]));
    expect(read("schedule-ca", "1.line.b8z_additions")).toMatchObject({
      ok: false,
      unsupported: true,
    });
    expect(JSON.stringify(read("schedule-ca", "1.line.b8z_additions"))).not.toContain("treaty");
  });

  it("two marked exempt items add up as one positive amount", () => {
    expect(
      treatyExemptionAddBack({
        otherIncomeItems: [
          { description: "a", amount: -5000, treatyExempt: true, californiaExempt: false },
          { description: "b", amount: -1200.4, treatyExempt: true, californiaExempt: false },
        ],
      }),
    ).toBe(6200);
  });
});

/*
 * schedule-ca-F29: "enter that amount on line 8z, column C as a positive
 * number, unless it is specifically exempted for state purposes"
 * (ca-540-sched-ca-inst-2025::sec::line-8-other-income::b15).
 */
describe("a treaty exemption California also exempts (schedule-ca-F29)", () => {
  it("exempt for California too: no add-back, California AGI is federal AGI", () => {
    const { read } = fields(inCalifornia(true));
    expect(read("schedule-ca", "1.line.b8z_federal")).toMatchObject({ ok: true, value: -5000 });
    expect(read("schedule-ca", "1.line.b8z_additions")).toMatchObject({ ok: false });
    expect(read("form-540", "line.17_ca_agi")).toMatchObject({ ok: true, value: 26400 });
  });

  it("not answered: asks for the line 8z items, and column C and Form 540 line 17 wait", () => {
    const { read, pending } = fields(inCalifornia(undefined));
    expect(pending).toContain(OTHER_INCOME_KEYS.otherItems);
    expect(read("schedule-ca", "1.line.b8z_additions")).toMatchObject({ ok: false });
    expect(read("schedule-ca", "1.line.b8z_additions")).not.toMatchObject({ unsupported: true });
    expect(read("form-540", "line.17_ca_agi")).toMatchObject({ ok: false });
  });
});

describe("readOtherIncomeItems: the treaty exemption mark", () => {
  it("keeps a true mark, drops a false mark, and refuses any other value", () => {
    expect(
      readOtherIncomeItems([
        { description: "a", amount: -5000, treatyExempt: true },
        { description: "b", amount: 700, treatyExempt: false },
        { description: "c", amount: 90 },
      ]),
    ).toEqual([
      { description: "a", amount: -5000, treatyExempt: true },
      { description: "b", amount: 700 },
      { description: "c", amount: 90 },
    ]);
    for (const mark of ["yes", 1, null]) {
      expect(readOtherIncomeItems([{ description: "a", amount: -5000, treatyExempt: mark }])).toBe(
        undefined,
      );
    }
  });
});
