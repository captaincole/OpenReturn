/*
 * REDACT_IDS unset: the code the feature added still runs (the tool wrapper, the
 * write guard, the engine's token check), and a return must behave as it did
 * before the feature existed. Each case is one the feature once broke.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { newTaxpayer, setScript } from "./scriptedCade";

const taxFacts = await import("../../src/mastra/db/taxFacts");
const { redactIds } = await import("../../src/mastra/models");

beforeAll(() => {
  delete process.env.REDACT_IDS;
});

describe("with REDACT_IDS unset, a tool works on the current filing whatever the thread", () => {
  it.each([
    ["the web app's thread", undefined],
    ["a thread the web app did not build (Mastra Studio, curl)", "studio-thread-3f6c1d"],
    ["a run with no memory (an eval)", null],
  ])("records a fact on %s", async (_name, thread) => {
    expect(redactIds()).toBe(false);
    const { scope, turn } = await newTaxpayer();
    const fact = { category: "identity", key: "identity.name.first", value: "Alex" };
    setScript(({ step, reply, call }) =>
      step > 0
        ? reply("Saved.")
        : call("record-tax-facts", { year: 2025, facts: [{ ...fact, sourceNote: "said" }] }),
    );
    expect(await turn("My first name is Alex.", thread)).toBe("Saved.");
    expect(await taxFacts.listFacts(scope)).toMatchObject([{ ...fact, taxYear: 2025 }]);
  });
});
