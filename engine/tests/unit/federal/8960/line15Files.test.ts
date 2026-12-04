/*
 * "Attach Form 8960 to your return if your modified adjusted gross income
 * (MAGI) is greater than the applicable threshold amount"
 * (irs-8960-inst-2025::sec::who-must-file::b01): line 15, MAGI less the
 * threshold, holds an amount above 0. careane's filing test counts her
 * royalty in an upper bound of MAGI over $125,000, but her MAGI is $123,081.
 */

import { describe, expect, it } from "vitest";
import { evaluateScenario } from "../../../../src/index.js";
import { careaneScenario as base } from "../../../scenarios/synthetic/careane/index.js";

describe("Form 8960 files only with an amount on line 15 (note e)", () => {
  it("leaves the return when MAGI is not over the threshold", () => {
    const result = evaluateScenario({
      filing: { id: "form-8960-line-15-test", taxYear: base.taxYear },
      facts: base.facts,
      decisions: base.decisions,
      authEmail: null,
    });
    const mustFile = result.forms.get("form-8960")?.mustFile;
    expect(mustFile?.ok ? mustFile.value : undefined).toBe(false);
  });
});
