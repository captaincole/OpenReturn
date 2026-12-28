/*
 * The refund and the amount owed on Home, Overview and the inspector are the lines Cade
 * reports: Form 1040 line 35a (not the overpayment on line 34) and Form 540 line 114 (not
 * line 111, which leaves out the penalties).
 */
import { describe, expect, it } from "vitest";
import { loadScenario } from "../../../../engine/tests/scenarios/index";
import { handleEngineRequest } from "../../../src/engine/engine.worker";

async function moneyOf(name: string, dropAnswers = false) {
  const scenario = await loadScenario(name);
  const response = await handleEngineRequest({
    id: 1,
    type: "evaluate",
    inputs: {
      filing: { id: name, taxYear: scenario.taxYear },
      facts: dropAnswers ? [] : scenario.facts,
      decisions: dropAnswers ? [] : scenario.decisions,
    },
  });
  if (!response.ok || response.type !== "evaluate") throw new Error("evaluate failed");
  return response.summary.money;
}

describe("a return with only a W-2", () => {
  it("shows its wages and what was withheld, before any question is answered", async () => {
    const { facts, taxYear } = await loadScenario("marcus");
    const response = await handleEngineRequest({
      id: 2,
      type: "evaluate",
      inputs: {
        filing: { id: "w2-only", taxYear },
        facts: facts.filter((fact) => fact.category === "wages"),
        decisions: [],
      },
    });
    if (!response.ok || response.type !== "evaluate") throw new Error("evaluate failed");
    /* Box 2 is $40,000; Form 8959 adds $391 of Additional Medicare Tax that was withheld. */
    expect(response.summary.money).toMatchObject({ wages: 220_000, federalWithheld: 40_391 });
    expect(response.summary.money).toMatchObject({ federalTax: null, federalRefund: null });
  }, 15_000);
});

describe("the balance of a return", () => {
  it("shows the refund the form pays when part of it goes to next year", async () => {
    expect(await moneyOf("musenge")).toMatchObject({ federalRefund: 2986, federalOwed: null });
  }, 15_000);

  it("shows the total amount due to California, penalties included", async () => {
    expect(await moneyOf("karldin")).toMatchObject({ caRefund: null, caOwed: 74023 });
  }, 15_000);

  it("shows no balance, never $0, for a return with no answers", async () => {
    expect(await moneyOf("alex", true)).toMatchObject({
      federalRefund: null,
      federalOwed: null,
      caRefund: null,
      caOwed: null,
    });
  }, 15_000);
});
