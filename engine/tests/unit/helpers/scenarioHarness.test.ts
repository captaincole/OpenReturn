import { describe, expect, it } from "vitest";
import { isGap, scenarioHarness } from "../../helpers/scenarioHarness.js";
import { alexScenario as base } from "../../scenarios/alex/index.js";

describe("scenarioHarness", () => {
  const { row, decision, decisionsWith, factsWith, evaluate } = scenarioHarness(base, {
    formId: "form-1040",
  });

  it("clones base fact metadata in row() and drops/replaces keys in factsWith()", () => {
    const extra = row("other", "test.custom_flag", true);
    expect(extra.userId).toBe(base.userId);
    expect(extra.taxYear).toBe(base.taxYear);
    expect(extra.id).toBe("f-test.custom_flag");

    const firstKey = base.facts[0]!.key;
    const dropped = factsWith({ [firstKey]: undefined }, [extra]);
    expect(dropped.some((fact) => fact.key === firstKey)).toBe(false);
    expect(dropped.find((fact) => fact.key === "test.custom_flag")?.value).toBe(true);

    const replaced = factsWith({ [firstKey]: "updated" });
    expect(replaced.find((fact) => fact.key === firstKey)?.value).toBe("updated");
  });

  it("replaces a decision key in decisionsWith() without duplicating it", () => {
    const key = "decisions.scope.filing_status";
    const updated = decisionsWith(key, "head_of_household");
    const matching = updated.filter((each) => each.decisionKey === key);
    expect(matching).toHaveLength(1);
    expect(matching[0]?.decision).toBe("head_of_household");

    const added = decision("decisions.scope.custom", true);
    expect(added.decisionKey).toBe("decisions.scope.custom");
    expect(added.userId).toBe(base.userId);
  });

  it("evaluates the base scenario and exposes files, field, value, line, missing, and pending", () => {
    const run = evaluate();
    expect(run.files("form-1040")).toBe(true);
    expect(run.value("form-1040", "line.1z")).toBe(run.line("line.1z"));
    expect(typeof run.line("line.1z")).toBe("number");
    expect(run.field("form-1040", "line.1z")?.ok).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.missingOf("form-1040")).toEqual([]);
    expect(run.pending.pendingFacts).toEqual([]);
    expect(isGap({ ok: false, reason: "x", unsupported: true })).toBe(true);
    expect(isGap(run.field("form-1040", "line.1z"))).toBe(false);
    expect(isGap(undefined)).toBe(false);

    const prefixed = scenarioHarness(base, { formId: "form-1040", linePrefix: "line." }).evaluate();
    expect(prefixed.line("1z")).toBe(run.line("line.1z"));
  });
});
