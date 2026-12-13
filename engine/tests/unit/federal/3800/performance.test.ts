/*
 * Regression tests for #322: empty Form 3800 table rows return undefined from
 * `info` alone without reading cross-form fields, `registerAllForms()` stays
 * one-shot per registry epoch, and one evaluation of `renald` stays fast.
 */

import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import { _resetRegistryForTests } from "../../../../src/defineForm.js";
import { bindingKind } from "../../../../src/engine.js";
import { tableBindings } from "../../../../src/federal/3800/tableBindings.js";
import type { Form3800Info } from "../../../../src/federal/3800/tax.js";
import { evaluateScenario } from "../../../../src/index.js";
import { registerAllForms } from "../../../../src/registry.js";
import { renaldScenario } from "../../../scenarios/synthetic/renald/index.js";

const throwingAccessor = new Proxy(
  {},
  {
    get(_target, key) {
      throw new Error(`Empty row unexpectedly read form field "${String(key)}"`);
    },
  },
);

describe("Form 3800 empty-row early exit (#322)", () => {
  it("skips cross-form reads for every empty Part III, IV, V, and VI table field", () => {
    const bindings = tableBindings();
    const emptyInfo: Form3800Info = {
      form3800Sources: { current: [], carryovers: [] },
      mustFile: {},
    };
    const entries = Object.entries(bindings);
    expect(entries.length).toBeGreaterThan(1_500);
    for (const [key, rule] of entries) {
      expect(rule(throwingAccessor, emptyInfo), `field ${key}`).toBeUndefined();
    }
  });

  it("re-registers all forms after _resetRegistryForTests", () => {
    registerAllForms();
    expect(bindingKind("form-1040.line.16")).toBe("binding");
    _resetRegistryForTests();
    expect(bindingKind("form-1040.line.16")).toBeUndefined();
    registerAllForms();
    expect(bindingKind("form-1040.line.16")).toBe("binding");
  });

  it("evaluates renald within budget on a warm engine", () => {
    const run = () =>
      evaluateScenario({
        filing: { id: "renald-perf", taxYear: renaldScenario.taxYear },
        facts: renaldScenario.facts,
        decisions: renaldScenario.decisions,
        authEmail: null,
      });
    // Warm up form registration and JIT once before measuring a single evaluation.
    run();
    const start = performance.now();
    const result = run();
    const elapsedMs = performance.now() - start;

    expect(result.forms.get("form-3800")?.mustFile.ok).toBe(true);
    // ~235 ms on a quiet machine; generous ceiling keeps CI flake-free while catching regressions.
    expect(elapsedMs).toBeLessThan(1_000);
  });
});
