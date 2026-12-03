/*
 * Form 3800 Part II's inputs from the rest of the return (src/federal/3800/tax.ts).
 */

import { describe, expect, it } from "vitest";
import { makeCreditCarryoverFactKey } from "../../../../src/facts/index.js";
import { line10bOf, type Form3800Info } from "../../../../src/federal/3800/tax.js";
import { evaluateScenario } from "../../../../src/index.js";
import { galadScenario } from "../../../scenarios/synthetic/galad/index.js";

const files = (...ids: string[]) =>
  Object.fromEntries(
    ids.map((id) => [id, { decisionKey: "test", value: true, derivation: undefined }]),
  );

const isGap = (value: unknown) => (value as { unsupported?: boolean })?.unsupported === true;

describe("line 10b with Form 8978 (3800-F15, line-10b::b01)", () => {
  /* A partner's Form 8978 with a -$1,000 line 14: a $1,000 credit on Schedule 3 line 6l. */
  const info = (gap?: string) =>
    ({
      filingStatus: "single",
      mustFile: files("form-8978"),
      form8978: { copies: [{ totals: { line14: -1_000 } }], ...(gap ? { gap } : {}) },
    }) as unknown as Form3800Info;

  it("adds Schedule 3 line 6l as the engine computes it", () => {
    expect(line10bOf({ "schedule-3.0.line.6l": 1_000 }, info())).toBe(1_000);
  });

  it("a Form 8978 gap is the gap of line 10b", () => {
    expect(isGap(line10bOf({}, info("test gap")))).toBe(true);
  });
});

describe("line 10b with Form 5695: Schedule 3 line 5a has rules", () => {
  it("adds line 5a when Form 5695 files, with no gap", () => {
    const info = {
      filingStatus: "single",
      mustFile: files("form-5695"),
    } as unknown as Form3800Info;
    expect(line10bOf({ "schedule-3.0.line.5a": 300 }, info)).toBe(300);
  });
});

describe("line 14 with Form 1116: Form 6251 line 7 less the AMT foreign tax credit", () => {
  /*
   * galad files Form 6251 with Form 1116: line 7 is $27,568 and the AMT
   * foreign tax credit (Form 6251 line 8) $8,535. A $500 Form 8826 carryover
   * files Form 3800, whose line 14 is $19,033 now that Form 6251 figures line 8.
   */
  const carryover = {
    ...galadScenario.facts[0]!,
    id: "f-carryover",
    category: "other",
    key: makeCreditCarryoverFactKey("access-2023"),
    value: { sourceForm: "8826", line: "1e", originYear: 2023, amount: 500, passive: false },
  };

  it("is a number, not the old gap", () => {
    const result = evaluateScenario({
      filing: { id: "form-3800-tmt-test", taxYear: galadScenario.taxYear },
      facts: [...galadScenario.facts, carryover],
      decisions: galadScenario.decisions,
      authEmail: null,
    });
    const field = result.forms
      .get("form-3800")
      ?.fields.find((each) => each.fieldId === "form-3800.0.line.14_tentative_minimum_tax");
    const six = (id: string) =>
      result.forms.get("form-6251")?.fields.find((each) => each.fieldId === `form-6251.${id}`)
        ?.result;
    const value = (cell: unknown) => (cell as { ok: boolean; value?: unknown }).value;
    expect(value(six("0.line.8_amt_foreign_tax_credit"))).toBe(8_535);
    expect(field?.result).toMatchObject({ ok: true, value: 27_568 - 8_535 });
  });
});
