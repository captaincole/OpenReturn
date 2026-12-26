/*
 * A plain number typed in the Ledger answers how much of the tax-exempt interest
 * California taxes, as the same answer given to Cade does (Schedule CA line 2
 * column C). The couple of tcb-ca-006 with one W-2 of $450,000 and $20,000 of
 * bond interest.
 */
import { expect, it } from "vitest";
import { loadAndEvaluateScenario } from "../../cade/src/mastra/loadScenario";
import {
  caScheduleCaAdditionKey,
  makeInterestFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../engine/src/facts/index";
import { inspectScenario } from "../../engine/tests/helpers/scenarioHarness";
import { tcbCa006Scenario as couple } from "../../engine/tests/scenarios/tcb-ca-006/index";
import { connectCade } from "../src/core/cade";
import { FilingStore } from "../src/core/filingStore";
import { createSqliteKernel } from "./support/sqliteKernel";

const KEY = caScheduleCaAdditionKey("2b");

async function bondReturn() {
  const kernel = await createSqliteKernel();
  await connectCade(kernel);
  const store = new FilingStore(kernel);
  const { id, ownerId, taxYear } = await store.createFiling(couple.taxYear, "Bonds");
  const record = (category: string, key: string, value: unknown) =>
    store.recordFact(id, taxYear, { category, key, value, sourceNote: "Typed in the Ledger" });
  const interest = (box8: number) =>
    record("investment_income", makeInterestFactKey("harbor"), { payerName: "Harbor", box8 });

  const wages = { box1: 450_000, box5: 450_000, box16: 450_000 };
  const w2 = makeW2FactKey("starbucks");
  for (const { category, key, value } of couple.facts) {
    if (category !== "wages") await record(category, key, value);
    else if (key === w2) await record(category, key, { ...(value as W2FactValue), ...wages });
  }
  for (const row of couple.decisions) {
    await store.recordDecision(id, taxYear, { ...row, sourceNote: "Synthetic" });
  }
  await store.recordDecision(id, taxYear, {
    decisionKey: "decisions.scope.must_file_schedule_ca",
    decision: true,
    rationale: "Synthetic",
  });
  await interest(20_000);

  const look = async () => {
    const { pending, value } = inspectScenario(
      await loadAndEvaluateScenario({ userId: ownerId, filingId: id }, { id, taxYear }),
    );
    return {
      asks: pending.pendingFacts.includes(KEY),
      agi: value("form-540", "line.17_ca_agi"),
      tax: value("form-540", "line.64_total_tax"),
    };
  };
  return { interest, look, answer: (amount: number) => record("state_local_tax", KEY, amount) };
}

it("settles the question, and asks again when the interest changes", async () => {
  const { answer, interest, look } = await bondReturn();
  expect(await look()).toEqual({ asks: true, agi: undefined, tax: undefined });
  await answer(20_000);
  expect(await look()).toEqual({ asks: false, agi: 470_000, tax: 35_220 });
  await answer(0);
  expect(await look()).toEqual({ asks: false, agi: 450_000, tax: 33_360 });
  await interest(30_000);
  expect((await look()).asks).toBe(true);
});
