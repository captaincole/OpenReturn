import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";

/*
 * Names through the real tools: the model has a token for each word of a name, the
 * tool stores what they stand for, letter for letter, and what it gives back holds
 * tokens again, also in a fact key that is built from a name.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-names-tools-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DECISION_REVIEW = "off";

const filings = await import("../../../../src/mastra/db/filings");
const { allValues, createTokenizer } = await import("../../../../src/mastra/db/idVault");
const { listFacts, recordFact } = await import("../../../../src/mastra/db/taxFacts");
const { tokenizedPages } = await import("../../../../src/mastra/documents/forModel");
const { resolveDeep } = await import("../../../../src/mastra/redact/idResolve");
const { replyContext } = await import("../../../../src/mastra/redact/idQuestion");
const { withIdTokens } = await import("../../../../src/mastra/redact/withIdTokens");
const { getCaseState } = await import("../../../../src/mastra/tools/core/caseState");
const { recordTaxFacts } = await import("../../../../src/mastra/tools/core/taxFacts");
const { recordDependent } = await import("../../../../src/mastra/tools/entities/recordDependent");
const { ingestTools } = await import("../../../../src/mastra/tools/ingest/ingestTools");
const priorYear = await import("../../../../src/mastra/tools/ingest/priorYearTools");

beforeAll(() => {
  process.env.REDACT_IDS = "1";
});
afterAll(() => {
  delete process.env.REDACT_IDS;
});

type Scope = { userId: string; filingId: string };
async function newFiling(): Promise<Scope> {
  const scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  return scope;
}

type Tool = { id: string; inputSchema?: unknown; execute?: (...args: never[]) => unknown };
const registry = ingestTools as unknown as Record<string, Tool>;
/* As Mastra calls it: the schema first, on the tokens. */
async function call(tool: Tool, scope: Scope, input: unknown) {
  const execute = withIdTokens(tool).execute as (...args: unknown[]) => Promise<unknown>;
  const parsed = (tool.inputSchema as z.ZodType).parse(input);
  const requestContext = new RequestContext([
    ["userId", scope.userId],
    ["userEmail", "owner@example.test"],
  ]);
  return await execute(parsed, { requestContext });
}
const factsOf = async (scope: Scope) => {
  const rows = await listFacts(scope, { filingId: scope.filingId });
  return new Map(rows.reverse().map((row) => [row.key, row.value]));
};
/* What a taxpayer types, as the model sees it. */
const typed = async (scope: Scope, text: string, question = "") =>
  (await createTokenizer(scope)).text(text, question && replyContext(question));
const tokensOf = (text: string) => text.match(/\[(?:NAME|EMAIL)-\d+[a-z]*\]/g) ?? [];
const recordInput = { year: 2025, relationship: "Son", dob: "03/01/2015", monthsLivedWithYou: 12 };

describe("names through the tools", () => {
  it("a W-2 as read from its PDF gives first and last name apart, letter for letter", async () => {
    const scope = await newFiling();
    const pdf = path.resolve(
      import.meta.dirname,
      "../../../fixtures/halvorsen_ng_2024/pdfs/fw2.pdf",
    );
    const read = await tokenizedPages(await createTokenizer(scope), readFileSync(pdf));
    const text = "pages" in read ? read.pages[0].text : "";
    expect(text).not.toMatch(/magnus|halvorsen/i);
    const [, first, last] = /(\[NAME-\d+\]) E +(\[NAME-\d+\])/.exec(text) ?? [];
    const token = (kind: string) => new RegExp(`\\[${kind}-1\\]`).exec(text)?.[0];
    const output = await call(registry["ingest-w2-structured"], scope, {
      year: 2025,
      employer: { name: "Pinnacle", ein: token("EIN") },
      employee: { firstName: first, middleInitial: "E", lastName: last, ssn: token("SSN") },
      box1: 148500,
      box2: 22847,
      box3: 148500,
      box4: 9207,
      box5: 148500,
      box6: 2153,
      box15: "CO",
      box16: 148500,
      box17: 6385,
    });
    expect(JSON.stringify(output)).not.toMatch(/magnus|halvorsen/i);
    const facts = await factsOf(scope);
    expect(facts.get("identity.name.first")).toBe("MAGNUS");
    expect(facts.get("identity.name.last")).toBe("HALVORSEN-NG");
  });

  it("a dependent's key is built from a name, comes back as tokens and leads to the same fact", async () => {
    const scope = await newFiling();
    const said = await typed(scope, "Our kids are José de la Cruz (10) and May Long (4).");
    const names = tokensOf(said);
    expect(said).toBe(`Our kids are ${names[0]} ${names[1]} (10) and ${names[2]} ${names[3]} (4).`);
    const first = (await call(recordDependent, scope, {
      ...recordInput,
      firstName: names[0],
      lastName: names[1],
    })) as { dependentId: string; factKey: string };
    expect(JSON.stringify(first)).not.toMatch(/jos|cruz/i);
    const second = await call(recordDependent, scope, {
      ...recordInput,
      firstName: names[2],
      lastName: names[3],
      relationship: "Daughter",
    });
    expect(JSON.stringify(second)).not.toMatch(/may|long/i);

    /* A correction, by the id as the model was shown it. */
    await call(recordDependent, scope, {
      ...recordInput,
      firstName: names[0],
      lastName: names[1],
      dependentId: first.dependentId,
      monthsLivedWithYou: 7,
    });
    const facts = await factsOf(scope);
    expect([...facts.keys()].sort()).toEqual(["dependent.jos-de-la-cruz", "dependent.may-long"]);
    expect(facts.get("dependent.jos-de-la-cruz")).toMatchObject({
      firstName: "José",
      lastName: "de la Cruz",
      monthsLivedWithYou: 7,
    });
  });

  it("a key the model writes from the tokens of a name is the key the tools build", async () => {
    const scope = await newFiling();
    const [theo, last] = tokensOf(await typed(scope, "My son is Theo O'Brien-Ng."));
    const { value } = await resolveDeep(scope, {
      key: `dependent.${theo}-${last}`,
      supportingFactKeys: [`education.credit_student.${theo}`],
      studentSlug: theo,
      sourceNote: `Stated by ${theo}'s parent`,
      student: { name: `${theo} ${last}` },
    });
    expect(value).toEqual({
      key: "dependent.theo-o-brien-ng",
      supportingFactKeys: ["education.credit_student.theo"],
      studentSlug: "theo",
      sourceNote: "Stated by Theo's parent",
      student: { name: "Theo O'Brien-Ng" },
    });
  });

  it("last year's names are tokens in the summary, and carried over as they were", async () => {
    const scope = await newFiling();
    await recordFact(scope, {
      id: crypto.randomUUID(),
      ...scope,
      taxYear: 2025,
      category: "prior_year",
      key: "prior_year_return.form_1040",
      value: {
        returnYear: 2024,
        lines: { line11: 180000 },
        filingStatus: "married_filing_jointly",
        taxpayer: { firstName: "Will", lastName: "Van Buren", occupation: "Engineer" },
        spouse: { firstName: "Zoë", lastName: "Van Buren" },
        dependents: [{ firstName: "Grace", lastName: "Van Buren", relationship: "Daughter" }],
      },
      sourceNote: "2024 Form 1040",
    });
    const summary = await call(priorYear.getPriorYearSummary, scope, { year: 2025 });
    expect(JSON.stringify(summary)).not.toMatch(/\bWill\b|Zoë|Grace|Buren/);
    const copied = await call(priorYear.confirmPriorYearCarryforward, scope, {
      year: 2025,
      fields: ["taxpayer_name", "spouse_name", "dependents"],
    });
    expect(JSON.stringify(copied)).not.toMatch(/grace|buren/i);
    const facts = await factsOf(scope);
    expect(facts.get("identity.name.first")).toBe("Will");
    expect(facts.get("identity.name.last")).toBe("Van Buren");
    expect(facts.get("identity.spouse.name.first")).toBe("Zoë");
    expect(facts.get("dependent.grace-van-buren")).toMatchObject({ firstName: "Grace" });
  });

  it("refuses a name where a number belongs, and a number where a name does", async () => {
    const scope = await newFiling();
    const said = await typed(scope, "I'm Dana Whitfield, SSN 666-12-3456.");
    const [dana] = tokensOf(said);
    expect(said).toContain("[SSN-1]");
    await expect(resolveDeep(scope, { ssn: dana })).rejects.toThrow("was given as a person's name");
    await expect(resolveDeep(scope, { firstName: "[SSN-1]" })).rejects.toThrow("as an SSN");
    /* Among other words a number is not taken for a name. */
    const { value } = await resolveDeep(scope, { payerName: `${dana}, account ending 12` });
    expect(value).toEqual({ payerName: "Dana, account ending 12" });
    await expect(resolveDeep(scope, { lastName: "NAME-2" })).rejects.toThrow("is not a token");
  });

  it("changes nothing in the case state of a family called Grant, May and Will Long but their names", async () => {
    const scope = await newFiling();
    const reply = await typed(scope, "Will Long and my wife is May Long", "What are your names?");
    const [will, long, may] = tokensOf(reply);
    await call(recordTaxFacts, scope, {
      year: 2025,
      facts: [
        { category: "identity", key: "identity.name.first", value: will, sourceNote: "stated" },
        { category: "identity", key: "identity.name.last", value: long, sourceNote: "stated" },
        { category: "identity", key: "identity.spouse.name.first", value: may, sourceNote: "s" },
        { category: "identity", key: "identity.spouse.name.last", value: long, sourceNote: "s" },
      ],
    });
    await call(recordDependent, scope, { ...recordInput, firstName: "Grant", lastName: long });
    const requestContext = new RequestContext([
      ["userId", scope.userId],
      ["userEmail", "owner@example.test"],
    ]);
    const run = getCaseState.execute as unknown as (...args: unknown[]) => Promise<unknown>;
    const real = JSON.stringify(await run({ year: 2025 }, { requestContext }));
    const shown = JSON.stringify(
      await (await createTokenizer(scope)).deep(JSON.parse(real) as unknown),
    );
    expect(shown).not.toMatch(/\b(?:Will|Grant|May) Long\b/);
    /* Any token there stands for a name or the address of the account: with these back it is the same text. */
    const values = new Map((await allValues(scope)).map(({ token, value }) => [token, value]));
    expect(shown.replace(/\[(?:NAME|EMAIL)-\d+[a-z]*\]/g, (token) => values.get(token)!)).toBe(
      real,
    );
    expect(real).toMatch(/\b(?:may|will|grant)\b/i);
  });
});

describe("the name of a company through the tools", () => {
  it("a W-2's employer is stored as printed, and its fact keys come back as tokens", async () => {
    const scope = await newFiling();
    const pdf = path.resolve(
      import.meta.dirname,
      "../../../fixtures/halvorsen_ng_2024/pdfs/fw2.pdf",
    );
    const read = await tokenizedPages(await createTokenizer(scope), readFileSync(pdf));
    const text = "pages" in read ? read.pages[0].text : "";
    expect(text).not.toMatch(/pinnacle|medtech/i);
    expect(text).toMatch(/\[ORG-1\]/);
    const output = await call(registry["ingest-w2-structured"], scope, {
      year: 2025,
      employer: { name: "[ORG-1]", ein: "[EIN-1]" },
      employee: { firstName: "Dana", lastName: "Whitfield", ssn: "[SSN-1]" },
      box1: 148500,
      box2: 22847,
      box3: 148500,
      box4: 9207,
      box5: 148500,
      box6: 2153,
      box15: "CO",
      box16: 148500,
      box17: 6385,
    });
    expect(JSON.stringify(output)).not.toMatch(/pinnacle|medtech/i);
    const facts = await factsOf(scope);
    const keys = [...facts.keys()].filter((key) => key.includes("pinnacle"));
    expect(keys.length).toBeGreaterThan(0);
    expect(JSON.stringify([...facts.values()])).toContain("Pinnacle MedTech Innovations Inc.");
    /* A key as the model is shown it leads back to the same fact. */
    const shown = await (await createTokenizer(scope)).deep({ keys });
    expect(JSON.stringify(shown)).not.toMatch(/pinnacle|medtech/i);
    expect((await resolveDeep(scope, shown)).value).toEqual({ keys });
  });

  it("typed in chat it is what the tool gets, and a payer may be a person", async () => {
    const scope = await newFiling();
    const said = await typed(
      scope,
      "I have a W-2 from Best Buy, and my landlord is Dana Whitfield",
    );
    expect(said).toBe("I have a W-2 from [ORG-1], and my landlord is [NAME-1] [NAME-2]");
    const { value } = await resolveDeep(scope, {
      employer: { name: "[ORG-1]" },
      payerName: "[NAME-1] [NAME-2]",
      key: "w2.[ORG-1].box1",
    });
    expect(value).toEqual({
      employer: { name: "Best Buy" },
      payerName: "Dana Whitfield",
      key: "w2.best-buy.box1",
    });
    await expect(resolveDeep(scope, { ein: "[ORG-1]" })).rejects.toThrow(
      "was given as the name of a company",
    );
  });
});
