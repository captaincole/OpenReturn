/*
 * A token names a number only inside the place that issued it. Ask The Tax Code
 * numbers its tokens for one call; a filing's vault numbers its own. If the Ask
 * page showed "[SSN-1]", the taxpayer could quote it to Cade, where "[SSN-1]" is
 * another person's number. So the Ask answer is stored with the real number, and
 * what the taxpayer quotes to Cade is the number itself.
 */

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { newTaxpayer, setScript } from "./scriptedCade";

/* Canon repeats whatever ID it was shown, as a hosted model would. */
vi.mock("../../src/mastra/canon/client", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../src/mastra/canon/client")>();
  return {
    ...real,
    askCanon: async ({ question }: { question: string }) => ({
      status: "ok",
      answer: `Yes: claim the dependent with SSN ${/\[SSN-\d+\]/.exec(question)?.[0]} [1].`,
      coverage: "covered",
      citations: [],
      missingDocuments: [],
      log: { steps: [] },
    }),
  };
});

const { Mastra } = await import("@mastra/core");
const taxFacts = await import("../../src/mastra/db/taxFacts");
const askThreads = await import("../../src/mastra/db/askThreads");
const { askTurnWorkflow } = await import("../../src/mastra/workflows/askTurn");

const OWN_SSN = "666-11-2222";
const DAUGHTER_SSN = "666-55-6666";

beforeAll(() => {
  process.env.REDACT_IDS = "1";
  new Mastra({ workflows: { askTurn: askTurnWorkflow }, logger: false });
});
afterAll(() => {
  delete process.env.REDACT_IDS;
});

describe("an Ask answer quoted into the return's conversation", () => {
  it("carries the number it was about, never the filing's own [SSN-1]", async () => {
    const { userId, scope, turn } = await newTaxpayer();
    const shown: string[] = [];
    setScript(({ said, step, reply, call }) => {
      shown.push(said);
      if (step > 0 || !said.includes("Canon")) return reply("Noted.");
      const fact = { category: "dependents", key: "dependents.sam.ssn" };
      const value = /\[SSN-\d+\]/.exec(said)?.[0] ?? "no token";
      return call("record-tax-facts", {
        year: 2025,
        facts: [{ ...fact, value, sourceNote: "conversation" }],
      });
    });
    /* In the return's conversation the taxpayer's own SSN is the filing's [SSN-1]. */
    await turn(`My SSN is ${OWN_SSN}.`);
    expect(shown.at(-1)).toBe("My SSN is [SSN-1].");

    /* On the Ask page the daughter's SSN is that call's [SSN-1]. */
    const { threadId, turnId } = await askThreads.createAskThread(
      userId,
      `Can I claim my daughter Sam, SSN ${DAUGHTER_SSN}, if she lived with me 7 months?`,
      ["federal"],
    );
    const run = await askTurnWorkflow.createRun({ resourceId: userId });
    await run.start({ inputData: { userId, threadId, turnId } });
    const answer = (await askThreads.getAskThread(userId, threadId))?.turns[0].answer;
    expect(answer).toBe(`Yes: claim the dependent with SSN ${DAUGHTER_SSN} [1].`);

    /* The taxpayer quotes the page to Cade, and Cade records what it was told. */
    await turn(`Canon says: ${answer} Please record Sam's SSN.`);
    expect(shown.at(-2)).toContain("[SSN-2]");
    const facts = await taxFacts.listFacts(scope);
    expect(facts.find((fact) => fact.key === "dependents.sam.ssn")?.value).toBe(DAUGHTER_SSN);
  });
});
