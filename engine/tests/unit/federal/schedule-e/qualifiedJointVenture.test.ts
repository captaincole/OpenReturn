/*
 * Line 2's QJV box (law audit schedule-e-F3). A qualified joint venture is "any
 * joint venture involving the conduct of a trade or business" whose only
 * members are the spouses, "both spouses materially participate (within the
 * meaning of section 469(h) without regard to paragraph (5) thereof)", on a
 * joint return (usc-26-2025::sec::s761::f;
 * irs-1040se-inst-2025::sec::qualified-joint-venture-qjv::b01). Each spouse
 * reports an interest "as separate properties" and checks the box "for each
 * property that is part of the QJV" (::b02). Built on tcb-us-005, an MFJ couple
 * with a jointly owned rental that elects QJV.
 */

import { describe, expect, it } from "vitest";
import { makeRentalFactKey, type RentalFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { multiFamily } from "../../../scenarios/tcb-us-005/facts.js";
import { tcbUs005Scenario as base } from "../../../scenarios/tcb-us-005/index.js";

const RENTAL = makeRentalFactKey("1-add");

function evaluateWith(rentals: Record<string, RentalFactValue>) {
  // The rentals take the jointly owned rental's place, before the royalty (column order).
  const facts: TaxFactRow[] = base.facts.flatMap((fact) =>
    fact.key !== RENTAL
      ? [fact]
      : Object.entries(rentals).map(([id, value]) => ({
          ...fact,
          id: `f-${id}`,
          key: makeRentalFactKey(id),
          value,
        })),
  );
  const result = evaluateScenario({
    filing: { id: "qjv-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("schedule-e");
  const value = (id: string) => {
    const found = form?.fields.find((each) => each.fieldId === `schedule-e.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { value, missing: form?.missingInputs ?? [] };
}

/* Half of the rental's amounts, for one spouse's interest. */
const half = (owner: "taxpayer" | "spouse"): RentalFactValue => ({
  ...multiFamily,
  owner,
  rentsReceived: 500,
  expenses: { advertising: 15000 },
});

describe("the QJV box (schedule-e-F3)", () => {
  it("checks it when both spouses materially participate in a rental business", () => {
    const run = evaluateWith({ "1-add": multiFamily });
    expect(run.value("0.line.2_qjv_a")).toBe(true);
  });

  it("checks it on each spouse's separate property", () => {
    const run = evaluateWith({
      "1-add-taxpayer": half("taxpayer"),
      "1-add-spouse": half("spouse"),
    });
    expect(run.value("0.line.2_qjv_a")).toBe(true);
    expect(run.value("0.line.2_qjv_b")).toBe(true);
  });

  it("leaves it unchecked for property that is not a trade or business", () => {
    const run = evaluateWith({ "1-add": { ...multiFamily, tradeOrBusiness: false } });
    expect(run.value("0.line.2_qjv_a")).toBe(false);
  });

  it("leaves it unchecked when only one spouse materially participates", () => {
    const value = { ...multiFamily, bothSpousesMateriallyParticipated: false };
    expect(evaluateWith({ "1-add": value }).value("0.line.2_qjv_a")).toBe(false);
  });

  it("asks for the property when an election test is unstated", () => {
    const unstated = { ...multiFamily, bothSpousesMateriallyParticipated: undefined };
    const run = evaluateWith({ "1-add": unstated });
    expect(run.value("0.line.2_qjv_a")).toBeUndefined();
    expect(run.missing).toContain(RENTAL);
  });

  it("is never checked on a separate return", () => {
    const run = evaluateScenario({
      filing: { id: "qjv-mfs-test", taxYear: base.taxYear },
      facts: base.facts.map((fact) =>
        fact.key === RENTAL ? { ...fact, value: { ...multiFamily, owner: "taxpayer" } } : fact,
      ),
      decisions: base.decisions.map((decision) =>
        decision.decisionKey === "decisions.scope.filing_status"
          ? { ...decision, decision: "married_filing_separately" }
          : decision,
      ),
      authEmail: null,
    });
    const box = run.forms
      .get("schedule-e")
      ?.fields.find((each) => each.fieldId === "schedule-e.0.line.2_qjv_a")?.result;
    expect(box?.ok ? box.value : undefined).toBe(false);
  });
});
