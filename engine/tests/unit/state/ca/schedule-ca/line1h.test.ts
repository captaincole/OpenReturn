/*
 * Source: 2025 Schedule CA (540) instructions, line 1h: "Employer health savings
 * account (HSA) contribution – Enter the amount of any employer HSA contribution
 * from federal Form W-2 ... box 12, code W on line 1h, column C"
 * (ca-540-sched-ca-inst-2025::sec::h-other-earned-income::b02).
 */

import { describe, expect, it } from "vitest";
import { jisao, run } from "./helpers.js";

describe("Schedule CA line 1h column C: the employer HSA contribution", () => {
  // jisao's W-2 box 12 code W: the employer put $1,500 in her HSA (jisao/facts.ts).
  const { value } = run(jisao.facts);

  it("prints on line 1h with its type, not on line 1a", () => {
    expect(value("schedule-ca.0.line.1h_additions")).toBe(1500);
    expect(value("schedule-ca.0.line.1h_income_type")).toContain("Employer HSA contribution");
    expect(value("schedule-ca.0.line.1a_additions")).toBeUndefined();
  });

  it("still reaches line 1z column C", () => {
    expect(value("schedule-ca.0.line.1z_additions")).toBeGreaterThanOrEqual(1500);
  });
});
