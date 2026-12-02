/*
 * The California Competes Tax Credit next to the other Schedule P (540)
 * Section B2 credits: after FTB 3809's TTA credit (toveine), before FTB
 * 3592's College Access Tax Credit (narg), and a gap when lines 16 to 18 are
 * full. The DECISION 3531-2 in state/ca/3531/creditUsed.ts sets the order.
 */

import { describe, expect, it } from "vitest";
import { CA_COLLEGE_ACCESS_KEYS } from "../../../../../src/facts/index.js";
import { nargScenario as narg } from "../../../../scenarios/synthetic/narg/index.js";
import { toveineScenario as toveine } from "../../../../scenarios/synthetic/toveine/index.js";
import type { Scenario } from "../../../../types.js";
import { competesRows, evaluate } from "./helpers.js";

const K1 = {
  entityName: "Delta Breeze Robotics LP",
  entityIdType: "fein" as const,
  entityId: "843531907",
  agreementNumber: "240918-0001",
  yearEarned: 2025,
};

const withCompetes = (scenario: Scenario, credit: number) => {
  const rows = competesRows(scenario);
  return [...scenario.facts, rows.passThrough("k1", { ...K1, credit }), rows.carryovers([])];
};

const sectionB2 = (run: ReturnType<typeof evaluate>, line: number, column: string) =>
  run.value(`schedule-p.3.part3.${line}_${column}`);

describe("before College Access (narg)", () => {
  it("takes line 16 and moves the College Access credit to line 17", () => {
    const before = evaluate(narg, narg.facts);
    expect(sectionB2(before, 16, "credit_code")).toBe("235");
    const run = evaluate(narg, withCompetes(narg, 10000));
    expect(sectionB2(run, 16, "credit_code")).toBe("233");
    expect(sectionB2(run, 16, "credit_used_col_b")).toBe(10000);
    expect(sectionB2(run, 17, "credit_code")).toBe("235");
    expect(sectionB2(run, 17, "credit_amount_col_a")).toBe(14000);
    // The tax left after code 233: 20,135 − 10,000 (decision 3531-2's example).
    expect(sectionB2(run, 17, "credit_used_col_b")).toBe(10135);
    expect(run.value("form-3592.0.line.6a_credit_claimed")).toBe(10135);
    expect(run.value("form-3592.0.line.7_credit_carryover_future_years")).toBe(3865);
    expect(run.line("8a_credit_claimed")).toBe(10000);
  });

  it("leaves narg's lines as they were with no FTB 3531 facts", () => {
    const run = evaluate(narg, narg.facts);
    expect(run.files("form-3531")).toBe(false);
    expect(sectionB2(run, 16, "credit_used_col_b")).toBe(14000);
    expect(run.value("form-540.line.45_schedule_p_credits")).toBe(17657);
  });
});

describe("after the TTA credit (toveine)", () => {
  it("takes the line after code 210 and the tax it leaves", () => {
    const before = evaluate(toveine, toveine.facts);
    const tta = sectionB2(before, 16, "credit_used_col_b") as number;
    const left = sectionB2(before, 16, "tax_balance_col_c") as number;
    const run = evaluate(toveine, withCompetes(toveine, 1000));
    expect(sectionB2(run, 16, "credit_code")).toBe("210");
    expect(sectionB2(run, 16, "credit_used_col_b")).toBe(tta);
    expect(sectionB2(run, 17, "credit_code")).toBe("233");
    expect(sectionB2(run, 17, "credit_used_col_b")).toBe(Math.min(1000, left));
  });
});

describe("TTA, California Competes, College Access", () => {
  it("fill lines 16, 17 and 18 in that order", () => {
    const college = {
      ...competesRows(toveine).carryovers([]),
      id: "f-college",
      key: CA_COLLEGE_ACCESS_KEYS.carryover,
      value: 500,
    };
    const run = evaluate(toveine, [...withCompetes(toveine, 1000), college]);
    expect(sectionB2(run, 16, "credit_code")).toBe("210");
    expect(sectionB2(run, 17, "credit_code")).toBe("233");
    expect(sectionB2(run, 18, "credit_code")).toBe("235");
    // Line 19 has no fourth credit: blank (ca-540-sched-p-inst-2025::sec::to-complete-part-iii::b01).
    const line19 = run.field("schedule-p.3.part3.19_credit_code") as { unsupported?: boolean };
    expect(line19?.unsupported).not.toBe(true);
    expect(sectionB2(run, 19, "credit_code")).toBeUndefined();
  });
});
