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
