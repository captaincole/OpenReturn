import { describe, expect, it } from "vitest";
import { resultGaps } from "../../src/resultGaps.js";
import {
  assumedNone,
  blocked,
  ok,
  unsupported,
  type BaseFormField,
  type DerivationResult,
  type EvaluatedForm,
  type GapRoot,
} from "../../src/types.js";

/* The fields of the forms that file; a form that does not file has none. */
function gapsOf(results: Record<string, DerivationResult<unknown>>): GapRoot[] {
  const fields = Object.entries(results).map(([fieldId, result]) => ({
    fieldId,
    label: `Label of ${fieldId}`,
    result,
  }));
  const form = { formId: "any", fields } as unknown as EvaluatedForm<BaseFormField>;
  return resultGaps(new Map([["any", form]]));
}

const amount = (value: number) => ok(value, "test", []);
const blank = blocked("blank");
const behind = (root: GapRoot) => ({ ...blank, behindGap: root });

const ROOT: GapRoot = {
  fieldId: "schedule-e.1.line.41",
  reason: "Acme (K-1): box 6 has no route.",
};
const FIGURED = {
  "form-1040.line.24": amount(5000),
  "form-1040.line.33": amount(6000),
  "form-1040.line.35a": amount(1000),
  "form-1040.line.37": blank,
};

describe("resultGaps", () => {
  it("is empty when the tax, the payments and the refund are figured", () => {
    expect(gapsOf(FIGURED)).toEqual([]);
  });

  it("is empty for gaps that leave no result line blank", () => {
    const gaps = {
      "form-5713.1.line.7b_no": unsupported("The No box cannot be reached."),
      "form-2441.1.line.30": unsupported("No fact splits the benefits."),
      "form-2441.0.line.3": behind({ fieldId: "form-2441.1.line.30", reason: "No fact." }),
    };
    expect(gapsOf({ ...FIGURED, ...gaps })).toEqual([]);
  });

  it("names the gap the tax is blank behind, once", () => {
    const unfigured = {
      "form-1040.line.8": behind(ROOT),
      "form-1040.line.24": behind(ROOT),
      "form-1040.line.35a": behind(ROOT),
      "form-1040.line.37": behind(ROOT),
    };
    expect(gapsOf({ ...FIGURED, ...unfigured })).toEqual([ROOT]);
  });

  it("names a gap on the result line itself, and none that a reader counts as nothing", () => {
    expect(gapsOf({ ...FIGURED, "form-1040.line.37": unsupported("No penalty rule.") })).toEqual([
      { fieldId: "form-1040.line.37", reason: "No penalty rule." },
    ]);
    expect(gapsOf({ ...FIGURED, "form-1040.line.37": assumedNone("None applies.") })).toEqual([]);
  });

  it("counts a gap on a California return alone", () => {
    const california = { "form-540.line.64_total_tax": behind(ROOT) };
    expect(gapsOf({ ...FIGURED, ...california })).toEqual([ROOT]);
  });

  it("names the gaps that the first one hides from the result", () => {
    const second: GapRoot = { fieldId: "schedule-d.0.line.11", reason: "Bolt (K-1): no route." };
    const gaps = {
      "form-1040.line.24": behind(ROOT),
      "form-1040.line.7a": behind(second),
    };
    expect(gapsOf({ ...FIGURED, ...gaps })).toEqual([ROOT, second]);
  });

  it("does not repeat a row's reason that a total's reason holds", () => {
    const total: GapRoot = { fieldId: "schedule-e.1.line.41", reason: `${ROOT.reason} Bolt too.` };
    const row: GapRoot = { fieldId: "form-1040.line.2b", reason: ROOT.reason };
    const gaps = { "form-1040.line.24": behind(row), "schedule-1.0.line.5": behind(total) };
    expect(gapsOf({ ...FIGURED, ...gaps })).toEqual([total]);
  });

  it("names a blank tax with no gap behind it by the line's label", () => {
    expect(gapsOf({ ...FIGURED, "form-1040.line.24": blank, "form-1040.line.35a": blank })).toEqual(
      [
        {
          fieldId: "form-1040.line.24",
          reason: "Label of form-1040.line.24: blank, and nothing recorded says why.",
        },
      ],
    );
  });
});
