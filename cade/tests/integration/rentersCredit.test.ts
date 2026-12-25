/*
 * California's renter's credit, from the question to Form 540 line 46. The
 * engine asks nothing about rent (Form 540's QUESTIONS.md, item 4), so the case
 * state says when Cade asks, his instructions say what he records, and the
 * tools here write it to a real app.db, a temp file.
 */

import { RequestContext } from "@mastra/core/request-context";
import { evaluateScenario } from "@openreturn/engine";
import { CA_RENTERS_CREDIT_KEY } from "@openreturn/engine/facts";
import { loadScenario } from "@openreturn/engine/scenarios";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { CadeRequestContext } from "../../src/mastra/server/requestContext";

/* Set before the db modules load: they read the paths when they first open. */
const dir = mkdtempSync(path.join(tmpdir(), "openreturn-renters-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");

const { cadeInstructions } = await import("../../src/mastra/agents/cade.instructions");
const filings = await import("../../src/mastra/db/filings");
const taxFacts = await import("../../src/mastra/db/taxFacts");
const decisions = await import("../../src/mastra/db/aiDecisions");
const { buildCaseStateForScenario, getCaseState } =
  await import("../../src/mastra/tools/core/caseState");
const { recordTaxFacts } = await import("../../src/mastra/tools/core/taxFacts");

const OCCUPATION = "identity.occupation";
const alex = await loadScenario("alex");
/* A couple with $97,500 of California income. */
const tomas = await loadScenario("tomas");
/* A couple with $16,500, whose exemption credits leave no California tax. */
const lowIncome = await loadScenario("tcb-ca-003");

/* Alex, single with one W-2, on other wages. */
const alexFacts = (wages: number) =>
  alex.facts.map((fact) =>
    fact.category === "wages"
      ? { ...fact, value: { ...(fact.value as object), box1: wages, box16: wages } }
      : fact,
  );

const caseStateOf = ({ facts, decisions: rows }: Pick<typeof alex, "facts" | "decisions">) =>
  buildCaseStateForScenario(
    evaluateScenario({
      filing: { id: "test", taxYear: 2025 },
      facts,
      decisions: rows,
      authEmail: "owner@example.test",
    }),
  );
const alexOn = (wages: number) => caseStateOf({ ...alex, facts: alexFacts(wages) });

describe("the case state asks about rent", () => {
  /* "$53,994 or less if single or married/RDP filing separately" (ca-540nr-booklet-2025::sec::franchise-tax-board::b05). */
  it("up to the limit for the filing status, and the question blocks nothing", () => {
    expect(alexOn(53_994)).toMatchObject({ askAboutRent: true, readyToFile: true });
    expect(alexOn(53_995)).toMatchObject({ askAboutRent: false, readyToFile: true });
    // "$107,988 or less if married/RDP filing jointly" (the same block).
    expect(caseStateOf(tomas).askAboutRent).toBe(true);
  });

  // The child's income adds $1,000 to the couple's wages on line 17.
  it.each([
    [106_988, true],
    [106_989, false],
  ] as const)("uses the joint California limit at $%i of wages", (wages, askAboutRent) => {
    const facts = tomas.facts.map((fact) =>
      fact.category === "wages"
        ? { ...fact, value: { ...(fact.value as object), box1: wages, box16: wages } }
        : fact,
    );
    expect(caseStateOf({ ...tomas, facts })).toMatchObject({ askAboutRent, readyToFile: true });
  });

  it("takes the joint $120 credit only after the qualifying answers", () => {
    const before = caseStateOf(tomas);
    const facts = [
      ...tomas.facts,
      {
        ...tomas.facts[0],
        id: "rent",
        category: "other",
        key: CA_RENTERS_CREDIT_KEY,
        value: {
          paidRentHalfYear: true,
          exemptPropertyHalfYear: false,
          homeownersExemption: "none",
        },
        sourceNote: "Synthetic couple's qualification record",
      },
    ];
    const after = caseStateOf({ ...tomas, facts });
    expect(after).toMatchObject({ readyToFile: true, askAboutRent: false });
    expect(after.money?.stateTax).toBe(before.money!.stateTax! - 120);
  });

  it("not with no tax left for the credit to reduce", () => {
    const answers = [OCCUPATION, "identity.spouse.occupation", "identity.phone"].map((key) => ({
      ...lowIncome.facts[0],
      id: key,
      category: "identity",
      key,
      value: "415-555-0100",
    }));
    const facts = [...lowIncome.facts, ...answers];
    expect(caseStateOf({ ...lowIncome, facts })).toMatchObject({
      askAboutRent: false,
      money: { stateTax: 0 },
    });
  });

  it("not while another answer is pending", () => {
    const facts = alexFacts(50_000).filter((fact) => fact.key !== OCCUPATION);
    expect(caseStateOf({ ...alex, facts })).toMatchObject({
      askAboutRent: false,
      pendingFacts: [OCCUPATION],
    });
  });
});

const userId = "owner-test";
const scope = { userId, filingId: crypto.randomUUID() };
const context = {
  requestContext: new RequestContext<CadeRequestContext>([
    ["userId", userId],
    ["userEmail", "owner@example.test"],
  ]),
};

const call = (tool: unknown, input: unknown) =>
  (
    tool as { execute: (input: unknown, context: unknown) => Promise<Record<string, unknown>> }
  ).execute(input, context);

const stateNow = () => call(getCaseState, { year: alex.taxYear });

/* What Cade's instructions tell him to record: the row of the rent question. */
const rentRow = cadeInstructions
  .split("\n")
  .find((line) => line.startsWith("|") && line.includes("`askAboutRent`"));
const recordedFor = (answer: "No" | "Yes") => {
  const value = rentRow?.match(new RegExp(`${answer}: \`(\\{.*?\\})\``))?.[1];
  return value === undefined ? undefined : (JSON.parse(value) as Record<string, unknown>);
};
const record = (value: unknown) =>
  call(recordTaxFacts, {
    year: alex.taxYear,
    facts: [{ category: "other", key: CA_RENTERS_CREDIT_KEY, value, sourceNote: "verbal" }],
  });

beforeAll(async () => {
  const owned = { ...scope, taxYear: alex.taxYear };
  await filings.createOwnerFiling(owned);
  await taxFacts.recordFacts(
    scope,
    alexFacts(50_000).map(({ category, key, value }) => ({
      ...owned,
      id: crypto.randomUUID(),
      category,
      key,
      value,
      sourceNote: "test",
    })),
  );
  for (const row of alex.decisions) {
    const { decisionKey, decision, rationale, supportingFactKeys, confidence } = row;
    await decisions.recordDecision(scope, {
      ...owned,
      id: crypto.randomUUID(),
      decisionKey,
      decision,
      rationale,
      supportingFactKeys,
      confidence,
    });
  }
});

/*
 * One conversation, in order: each test continues from the rows the one before
 * it wrote. $50,000 less the standard deduction of $5,706 is $44,294: $1,193 in
 * the tax table, less the $153 exemption credit, is $1,040.
 */
describe("the rent answers, as Cade's instructions say to record them", () => {
  it("names the tool, the category and the key", () => {
    expect(rentRow).toContain("`record-tax-facts` category `other`");
    expect(rentRow).toContain(`\`${CA_RENTERS_CREDIT_KEY}\``);
    expect(recordedFor("No")).toEqual({ paidRentHalfYear: false });
    expect(recordedFor("Yes")).toEqual({ paidRentHalfYear: true });
  });

  it("comes before the documents at the hand-off", () => {
    const handOff = cadeInstructions.split("## Hand-off when ready")[1];
    const [beforeDocuments] = handOff.split("Call `generate-tax-documents`");
    expect(beforeDocuments).toContain("when `askAboutRent` is `true`, ask the rent question");
  });

  it("a no closes the question in one answer", async () => {
    expect(await stateNow()).toMatchObject({ askAboutRent: true, money: { stateTax: 1040 } });
    // A follow-up answer alone does not say whether the taxpayer paid rent.
    await record({ homeownersExemption: "none" });
    expect(await stateNow()).toMatchObject({ askAboutRent: true, pendingFacts: [] });
    // The engine reads an object only: a bare yes is no answer.
    await record(true);
    expect(await stateNow()).toMatchObject({ askAboutRent: true });
    await record(recordedFor("No"));
    expect(await stateNow()).toMatchObject({
      askAboutRent: false,
      pendingFacts: [],
      money: { stateTax: 1040 },
    });
  });

  it("a yes makes the engine ask the rest, and the credit lowers the tax by $60", async () => {
    await record(recordedFor("Yes"));
    expect(await stateNow()).toMatchObject({
      askAboutRent: false,
      pendingFacts: [CA_RENTERS_CREDIT_KEY],
      money: null,
    });
    await record({
      ...recordedFor("Yes"),
      exemptPropertyHalfYear: false,
      homeownersExemption: "none",
    });
    expect(await stateNow()).toMatchObject({ pendingFacts: [], money: { stateTax: 980 } });
  });
});
