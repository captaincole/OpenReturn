/*
 * Part III law-audit findings: what lines 13 and 14 report and how lines 22d
 * and 31d follow them (irs-8938-inst-2025::sec::part-iii::b01, line-22::b01,
 * line-31::b01; 26 CFR 1.6038D-4(a)(8)).
 */

import { describe, expect, it } from "vitest";
import { base, decisionsWith, evaluate } from "./fixture.js";

describe("8938-F8: credits behind a gap on Form 1040 line 16", () => {
  it("leaves lines 13g and 14g blank behind the gap, not blank as if no credit were claimed", () => {
    const decisions = decisionsWith({ "decisions.scope.must_file_4972": true });
    const run = evaluate(base.facts, decisions);
    expect(run.field("form-1040", "line.16")).toMatchObject({ ok: false, unsupported: true });
    for (const id of [
      "0.line.13g_accounts_credits_col_c",
      "0.line.14g_other_assets_credits_col_c",
    ]) {
      const result = run.field("form-8938", id) as { ok: boolean; behindGap?: { fieldId: string } };
      expect(result.ok, id).toBe(false);
      expect(result.behindGap?.fieldId, id).toBe("form-1040.line.16");
    }
  });
});
