/*
 * REDACT_IDS unset: the code the feature added still runs (the tool wrapper, the
 * write guard, the engine's token check), and a return must behave as it did
 * before the feature existed. Each case is one the feature once broke.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { newTaxpayer, setScript } from "./scriptedCade";

const taxFacts = await import("../../src/mastra/db/taxFacts");
const { getAppDb } = await import("../../src/mastra/db/appDb");
const { loadAndEvaluateScenario } = await import("../../src/mastra/loadScenario");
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

describe("with REDACT_IDS unset, names and notes that resemble a token are ordinary data", () => {
  const keysOf = async (scope: { userId: string; filingId: string }) =>
    (await taxFacts.listFacts(scope)).map((fact) => fact.key);

  /* The tool builds the key from the payer's name: the model has no say in it. */
  it("ingests a 1099-R from a payer named US Bank 401(k) Plan", async () => {
    const { scope, turn } = await newTaxpayer();
    setScript(({ step, reply, call }) => {
      if (step === 0) return call("load_tool", { toolNames: ["ingest-1099-r"] });
      if (step > 1) return reply("Done.");
      return call("ingest-1099-r", {
        year: 2025,
        payer: { name: "US Bank 401(k) Plan", tin: "12-3456789" },
        boxes: { box1: 10000, box2a: 10000, box7: "7", box7IraSepSimple: false },
      });
    });
    await turn("My 1099-R: payer US Bank 401(k) Plan, gross 10,000, code 7.");
    expect(await taxFacts.listFacts(scope)).toMatchObject([
      {
        key: expect.stringContaining("us-bank-401-k-plan"),
        value: { payerName: "US Bank 401(k) Plan", box1: 10000 },
      },
    ]);
  });

  /* The key's slug is the model's (a second account at one bank) or the payer's name. */
  it.each([
    ["Ally Bank", "ally-bank-2", "account.ally-bank-2.interest"],
    ["First Bank-2", undefined, "account.first-bank-2.interest"],
    ["Acct 1 Credit Union", undefined, "account.acct-1-credit-union.interest"],
  ])("ingests a 1099-INT from %s, slug %s", async (name, accountSlug, key) => {
    const { scope, turn } = await newTaxpayer();
    setScript(({ step, reply, call }) => {
      if (step === 0) return call("load_tool", { toolNames: ["ingest-1099-int"] });
      if (step > 1) return reply("Done.");
      return call("ingest-1099-int", {
        year: 2025,
        accountSlug,
        payer: { name, tin: "12-3456789" },
        box1: 120,
      });
    });
    await turn(`I have a 1099-INT from ${name}, interest 120.`);
    expect(await keysOf(scope)).toEqual([key]);
  });

  it("records what a taxpayer or a form says in those words", async () => {
    const { scope, turn } = await newTaxpayer();
    const said = {
      "investment.payer_name": "Schwab Acct 2",
      "k1.footnote": "See [Box 12] of the W-2",
      "state.form_note": "[Form 540]",
      "business.name": "EIN 12",
      "dependents.tin-2.first_name": "Tin",
    };
    setScript(({ step, reply, call }) =>
      step > 0
        ? reply("Saved.")
        : call("record-tax-facts", {
            year: 2025,
            facts: Object.entries(said).map(([key, value]) => ({
              category: "other",
              key,
              value,
              sourceNote: "the taxpayer said so",
            })),
          }),
    );
    await turn("Five notes for my return.");
    const stored = await taxFacts.listFacts(scope);
    expect(Object.fromEntries(stored.map((fact) => [fact.key, fact.value]))).toEqual(said);
  });

  /* The first evaluation loads every form: allow it more than the default five seconds. */
  it(
    "still evaluates a filing that already holds such a key and value",
    { timeout: 20_000 },
    async () => {
      const { scope, turn } = await newTaxpayer();
      /* Rows as a build without the feature stored them: straight into the table. */
      for (const [key, value] of [
        [
          "account.ally-bank-2.interest",
          { payerName: "Ally Bank", payerTin: "12-3456789", box1: 120 },
        ],
        ["interest.payer_9.name", "Chase Savings Acct 123"],
      ] as const) {
        await getAppDb().execute({
          sql: `INSERT INTO tax_facts (id, user_id, filing_id, tax_year, category, fact_key, fact_value, source_note, created_at)
              VALUES (?, ?, ?, 2025, 'investment_income', ?, ?, 'Form 1099-INT', ?)`,
          args: [
            crypto.randomUUID(),
            scope.userId,
            scope.filingId,
            key,
            JSON.stringify(value),
            new Date().toISOString(),
          ],
        });
      }
      /* The return page, get-case-state and the PDFs all start from this evaluation. */
      const evaluated = await loadAndEvaluateScenario(scope, { id: scope.filingId, taxYear: 2025 });
      expect(evaluated.facts.map((fact) => fact.key).sort()).toEqual([
        "account.ally-bank-2.interest",
        "interest.payer_9.name",
      ]);
      let caseState = "";
      setScript(({ step, lastResult, reply, call }) => {
        if (step === 0) return call("get-case-state", { year: 2025 });
        caseState = lastResult;
        return reply("Done.");
      });
      await turn("Where are we?");
      expect(caseState).toContain('"factCount":2');
      expect(caseState).not.toContain("error-text");
    },
  );

  /* The filing never issued a token, so this is the taxpayer's own text, not a token to look up. */
  it("records a note that quotes text with a token's shape", async () => {
    const { scope, turn } = await newTaxpayer();
    const sourceNote = "taxpayer pasted: 'see [ACCT-1] and [SSN-2] on the worksheet'";
    const fact = { category: "other", key: "other.note_1", value: 12, sourceNote };
    setScript(({ step, reply, call }) =>
      step > 0 ? reply("Saved.") : call("record-tax-facts", { year: 2025, facts: [fact] }),
    );
    expect(await turn("A note for my return.")).toBe("Saved.");
    expect(await taxFacts.listFacts(scope)).toMatchObject([fact]);
  });

  /* An exact token as a fact's value or key is never real data, so storing it is still refused, flag on or off. */
  it("refuses a fact whose value is a token, and stores nothing", async () => {
    const { scope, turn } = await newTaxpayer();
    let result = "";
    setScript(({ step, lastResult, reply, call }) => {
      if (step === 0) {
        return call("record-tax-facts", {
          year: 2025,
          facts: [{ category: "other", key: "refund.note", value: "[ACCT-1]", sourceNote: "said" }],
        });
      }
      result = lastResult;
      return reply("Done.");
    });
    await turn("Use that account.");
    expect(result).toContain("error-text");
    expect(await keysOf(scope)).toEqual([]);
  });
});
