import { RequestContext } from "@mastra/core/request-context";
import { PLACEHOLDER_RE } from "@openreturn/engine";
import { ageAtYearEnd, getDependentFacts } from "@openreturn/engine/facts";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { replyContext } from "../../../../src/mastra/redact/idQuestion";

/*
 * A birth date on its way through every tool field that takes one: written any
 * way, passed as a token that shows only its year, stored as the MM/DD/YYYY the
 * engine reads, and counted there from the real day. The day before a birthday
 * counts (January 1, 1961 is 65 at the end of 2025), which no token can show.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-birth-date-fields-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DECISION_REVIEW = "off";

const filings = await import("../../../../src/mastra/db/filings");
const vault = await import("../../../../src/mastra/db/idVault");
const taxFacts = await import("../../../../src/mastra/db/taxFacts");
const { loadAndEvaluateScenario } = await import("../../../../src/mastra/loadScenario");
const { resolveDeep, putBack } = await import("../../../../src/mastra/redact/idResolve");
const { withIdTokens } = await import("../../../../src/mastra/redact/withIdTokens");
const { recordTaxFacts } = await import("../../../../src/mastra/tools/core/taxFacts");
const { recordDependent } = await import("../../../../src/mastra/tools/entities/recordDependent");
const { ingest1095A } = await import("../../../../src/mastra/tools/ingest/ingest1095A");

type Scope = { userId: string; filingId: string };
const newFiling = async (): Promise<Scope> => {
  const scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  return scope;
};
type Execute = (input: unknown, context: unknown) => Promise<unknown>;
const call = (tool: { id: string }, scope: Scope, input: unknown) =>
  (withIdTokens(tool) as { execute?: Execute }).execute!(input, {
    requestContext: new RequestContext([
      ["userId", scope.userId],
      ["userEmail", "owner@example.test"],
    ]),
  });
const record = (scope: Scope, category: string, facts: Record<string, unknown>) =>
  call(recordTaxFacts, scope, {
    year: 2025,
    facts: Object.entries(facts).map(([key, value]) => ({
      category,
      key,
      value,
      sourceNote: "said in chat",
    })),
  });
async function typed(scope: Scope, message: string, question = ""): Promise<string[]> {
  const tokenizer = await vault.createTokenizer(scope);
  const shown = await tokenizer.text(message, replyContext(question));
  return (shown.match(PLACEHOLDER_RE) ?? []).filter((token) => !token.startsWith("[NAME"));
}
const factOf = async (scope: Scope, key: string) =>
  (await taxFacts.listFacts(scope)).find((fact) => fact.key === key)?.value;
const infoOf = async (scope: Scope) =>
  (await loadAndEvaluateScenario(scope, { id: scope.filingId, taxYear: 2025 })).filingInfo;

beforeAll(() => void (process.env.REDACT_IDS = "1"));
afterAll(() => delete process.env.REDACT_IDS);

describe("a birth date in chat reaches the return, and the engine counts the age", () => {
  const written = (month: string, digits: [string, string], year: string) => [
    `${digits[0]}/${digits[1]}/${year}`,
    `${Number(digits[0])}/${Number(digits[1])}/${year.slice(2)}`,
    `${digits[0]}-${digits[1]}-${year}`,
    `${year}-${digits[0]}-${digits[1]}`,
    `${digits[0]}${digits[1]}${year}`,
    `${month} ${Number(digits[1])}, ${year}`,
    `${month.slice(0, 3)} ${Number(digits[1])} '${year.slice(2)}`,
    `${Number(digits[1])} ${month} ${year}`,
  ];
  it.each([
    ...written("January", ["01", "01"], "1961").map((text) => [text, "01/01/1961", true] as const),
    ...written("January", ["01", "02"], "1961").map((text) => [text, "01/02/1961", false] as const),
  ])("%j is stored as %j: 65 or older is %j", async (text, stored, old) => {
    const scope = await newFiling();
    const [token] = await typed(scope, `it's ${text}`, "What's your date of birth?");
    expect(token).toBe("[DOB-1961-1]");
    await record(scope, "identity", { "identity.dob": token, "identity.spouse.dob": token });
    expect(await factOf(scope, "identity.dob")).toBe(stored);
    expect(await infoOf(scope)).toMatchObject({
      taxpayerDateOfBirth: stored,
      taxpayerBornBeforeJan2_1961: old,
      spouseBornBeforeJan2_1961: old,
    });
  });
});

describe("every field that takes a birth date", () => {
  it("record-dependent: the engine reads the age", async () => {
    const scope = await newFiling();
    const [token] = await typed(scope, "Emma was born on April 12, 2015");
    await call(recordDependent, scope, {
      year: 2025,
      firstName: "Emma",
      lastName: "Reyes",
      relationship: "Daughter",
      dob: token,
      monthsLivedWithYou: 12,
    });
    const facts = await taxFacts.listFacts(scope);
    const [{ dependent }] = getDependentFacts(facts);
    expect(dependent.dob).toBe("04/12/2015");
    expect(ageAtYearEnd(dependent.dob, 2025)).toBe(10);
  });

  it("ingest-1095-a: recipient, spouse and covered people, and the coverage dates as printed", async () => {
    const scope = await newFiling();
    const page =
      "Recipient's date of birth 1982-04-12\nSpouse's date of birth 11/23/85\n" +
      "Coverage start date 01/01/2025";
    const [recipient, spouse, ...more] = await typed(scope, page);
    expect(more).toEqual([]);
    const { factKey } = (await call(ingest1095A, scope, {
      year: 2025,
      marketplaceId: "TX",
      policyNumber: "7788",
      recipient: { name: "Dana Reyes", dob: recipient },
      recipientSpouse: { name: "Lee Reyes", dob: spouse },
      coveredIndividuals: [
        { name: "Dana Reyes", dob: recipient, startDate: "01/01/2025", endDate: "12/31/2025" },
      ],
      months: Array.from({ length: 12 }, () => ({})),
      annualTotals: {},
    })) as { factKey: string };
    expect(await factOf(scope, factKey)).toMatchObject({
      recipient: { dob: "04/12/1982" },
      recipientSpouse: { dob: "11/23/1985" },
      coveredIndividuals: [{ dob: "04/12/1982", startDate: "01/01/2025" }],
    });
  });

  it("the facts Cade records himself, under any key", async () => {
    const scope = await newFiling();
    const [token] = await typed(scope, "DOB 5/6/2015");
    const person = { firstName: "Lee", lastName: "Reyes", dob: token };
    await record(scope, "dependents", { "dependent_care.qualifying_person.lee": person });
    await record(scope, "health_coverage", { "ca_health_coverage.member.lee": { person } });
    expect(await factOf(scope, "dependent_care.qualifying_person.lee")).toMatchObject({
      dob: "05/06/2015",
    });
    expect(await factOf(scope, "ca_health_coverage.member.lee")).toMatchObject({
      person: { dob: "05/06/2015" },
    });
  });
});

describe("a date that cannot be recorded as it is", () => {
  it("stops at the tool, which tells the model what to ask, and the answer goes through", async () => {
    const scope = await newFiling();
    const question = "What's your date of birth?";
    const [unsure] = await typed(scope, "12.04.1982", question);
    const refused = record(scope, "identity", { "identity.dob": unsure });
    await expect(refused).rejects.toThrow(
      "This date of birth can be read with its day or its month first. Nothing was done. " +
        "Ask the taxpayer for the full date with the month as a word.",
    );
    expect(await taxFacts.listFacts(scope)).toEqual([]);
    /* No question names a birth date now: the filing holds one that this can be. */
    const [sure] = await typed(scope, "12 April 1982", "Could you write that with the month?");
    expect([unsure, sure]).toEqual(["[DOB-1982-1]", "[DOB-1982-1b]"]);
    await record(scope, "identity", { "identity.dob": sure });
    expect(await factOf(scope, "identity.dob")).toBe("04/12/1982");
  });

  it("so do two of a list where one has its day first, until both are written out", async () => {
    const scope = await newFiling();
    const question = "What are the kids' dates of birth?";
    const [emma, liam] = await typed(scope, "Emma 13/04/2015, Liam 05/06/2018", question);
    await expect(resolveDeep(scope, { dob: liam })).rejects.toThrow(/day or its month first/);
    await expect(resolveDeep(scope, { dob: emma })).rejects.toThrow(/so may another one on file/);
    const [inWords] = await typed(scope, "Liam's is 5 June 2018", question);
    expect((await resolveDeep(scope, { dob: inWords })).value).toEqual({ dob: "06/05/2018" });
    expect((await resolveDeep(scope, { dob: emma })).value).toEqual({ dob: "04/13/2015" });
    await expect(resolveDeep(scope, { dob: liam })).rejects.toThrow(/day or its month first/);
  });

  it("and a day-first date that comes after one was recorded month first says so", async () => {
    const scope = await newFiling();
    const [own] = await typed(scope, "05/06/1982", "What's your date of birth?");
    await record(scope, "identity", { "identity.dob": own });
    expect(await factOf(scope, "identity.dob")).toBe("05/06/1982");
    const [spouse] = await typed(scope, "13/04/1984", "And your wife's date of birth?");
    await expect(record(scope, "identity", { "identity.spouse.dob": spouse })).rejects.toThrow(
      "This date of birth has its day first, and so may another one on file. Nothing was done. " +
        "Ask the taxpayer for every date of birth with the month as a word, and record each again.",
    );
    const dates = "Mine is 5 June 1982 and hers is 13 April 1984";
    const [mine, hers] = await typed(scope, dates, "What are both dates of birth, in words?");
    await record(scope, "identity", { "identity.dob": mine, "identity.spouse.dob": hers });
    expect(await factOf(scope, "identity.dob")).toBe("06/05/1982");
    expect(await factOf(scope, "identity.spouse.dob")).toBe("04/13/1984");
  });

  it("but the same date in words settles which way round it was", async () => {
    const scope = await newFiling();
    const question = "What's your date of birth?";
    const [digits] = await typed(scope, "05/06/1982", question);
    await typed(scope, "that is May 6, 1982. My son: 13/04/2015", question);
    expect((await resolveDeep(scope, { dob: digits })).value).toEqual({ dob: "05/06/1982" });
  });

  it("and one with no year", async () => {
    const scope = await newFiling();
    const [token] = await typed(scope, "My birthday is April 12");
    expect(token).toBe("[DOB-1]");
    await expect(resolveDeep(scope, { dob: token })).rejects.toThrow(/has no year/);
  });
});

describe("a token in the wrong place", () => {
  it("is refused by kind, and a miscopied one by its form", async () => {
    const scope = await newFiling();
    const [born, ssn] = await typed(scope, "DOB 4/12/1982, SSN 666-12-3456");
    await expect(resolveDeep(scope, { ssn: born })).rejects.toThrow(
      "This value was given as a date of birth, so it can't go in ssn.",
    );
    await expect(resolveDeep(scope, { dob: ssn })).rejects.toThrow(/given as an SSN/);
    for (const value of ["DOB-1982-1", "[DOB 1982-1]", "dob 1982-1", "DOB-1", "[DOB-1982]"]) {
      await expect(resolveDeep(scope, { dob: value })).rejects.toThrow(/token/);
    }
    await expect(resolveDeep(scope, { firstName: "[DOB-1983-1]" })).rejects.toThrow(/Unknown/);
  });

  it("goes back in full where no birth date is asked for, as it was written", async () => {
    const scope = await newFiling();
    const [born] = await typed(scope, "DOB April 12, 1982");
    const { value } = await resolveDeep(scope, { note: `born ${born}`, date: born });
    expect(value).toEqual({ note: "born April 12, 1982", date: "April 12, 1982" });
  });
});

describe("what a tool gives back", () => {
  it("shows the same person's token for the date in the form it was stored", async () => {
    const scope = await newFiling();
    const [born] = await typed(scope, "DOB April 12, 1982");
    const { used } = await resolveDeep(scope, { dob: born });
    expect(await putBack({ text: "dob 04/12/1982, not 104/12/1982" }, used)).toEqual({
      text: "dob [DOB-1982-1], not 104/12/1982",
    });
    const tokenizer = await vault.createTokenizer(scope);
    const facts = [
      { key: "identity.dob", value: "04/12/1982" },
      { key: "dependent.emma", value: { dob: "05/06/2015", dateOfDeath: "07/08/2025" } },
      { key: "asset.x", value: { placedInService: "2025-02-03" } },
    ];
    expect(await tokenizer.deep(facts)).toEqual([
      { key: "identity.dob", value: "[DOB-1982-1b]" },
      { key: "dependent.emma", value: { dob: "[DOB-2015-2]", dateOfDeath: "07/08/2025" } },
      { key: "asset.x", value: { placedInService: "2025-02-03" } },
    ]);
  });
});
