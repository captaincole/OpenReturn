import { RequestContext } from "@mastra/core/request-context";
import { PLACEHOLDER_RE } from "@openreturn/engine";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { replyContext } from "../../../../src/mastra/redact/idQuestion";

/*
 * A phone number and an email address on their way through Cade's real tools:
 * typed in chat, passed as a token, stored as the one form the engine reads, and
 * given back to the model as a token. The engine throws on a phone number that is
 * not ten digits, for the whole return, so a wrong one must stop at the tool.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-contact-fields-test-"));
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
const { ingestCareProviderStatement } =
  await import("../../../../src/mastra/tools/ingest/ingestCareProviderStatement");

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
const record = (scope: Scope, key: string, value: unknown) =>
  call(recordTaxFacts, scope, {
    year: 2025,
    facts: [{ category: "identity", key, value, sourceNote: "said in chat" }],
  });
/* What the model is shown for a message of the taxpayer's, and the tokens in it. */
async function typed(scope: Scope, message: string, question = "") {
  const tokenizer = await vault.createTokenizer(scope);
  const shown = await tokenizer.text(message, replyContext(question));
  return shown.match(PLACEHOLDER_RE) ?? [];
}
const factOf = async (scope: Scope, key: string) =>
  (await taxFacts.listFacts(scope)).find((fact) => fact.key === key)?.value;
const evaluated = (scope: Scope) =>
  loadAndEvaluateScenario(scope, { id: scope.filingId, taxYear: 2025 });

beforeAll(() => void (process.env.REDACT_IDS = "1"));
afterAll(() => delete process.env.REDACT_IDS);

describe("a phone number in chat reaches the return", () => {
  it.each([
    "(713) 555-0123",
    "713-555-0123",
    "713.555.0123",
    "7135550123",
    "713 555 0123",
    "1-713-555-0123",
    "+1 (713) 555-0123",
    "713-555-0123 x45",
  ])("written %j", async (written) => {
    const scope = await newFiling();
    const [token] = await typed(scope, `it's ${written}`, "What's your phone number?");
    expect(token).toBe("[PHONE-1]");
    await record(scope, "identity.phone", token);
    expect(await factOf(scope, "identity.phone")).toBe("713-555-0123");
    expect((await evaluated(scope)).filingInfo.taxpayerPhone).toBe("7135550123");
  });

  it("but not one the engine would throw on: the model is told what to ask", async () => {
    const scope = await newFiling();
    const [short] = await typed(scope, "555-0123", "What's your phone number?");
    await expect(record(scope, "identity.phone", short)).rejects.toThrow(
      "This phone number has no area code, so nothing was done. Leave the field out if the " +
        "tool allows it, or ask the taxpayer for the number with its area code.",
    );
    expect(await taxFacts.listFacts(scope)).toEqual([]);
  });

  it("another country's number goes as it is written, its plus sign too", async () => {
    const scope = await newFiling();
    const [token] = await typed(scope, "My mobile is +44 20 7946 0958");
    const { value } = await resolveDeep(scope, { mobile: ` "${token}". ` });
    expect(value).toEqual({ mobile: "+44 20 7946 0958" });
  });
});

describe("every field that takes a phone number or an address", () => {
  it("gets the form its reader wants, in the ingest tools too", async () => {
    const scope = await newFiling();
    const [phone, payer] = await typed(scope, "Phone: (832) 555-0144, fax: 800.555.0177");
    await call(ingestCareProviderStatement, scope, {
      year: 2025,
      name: "Bright Days",
      address: { line1: "1 Elm St", city: "Houston", state: "TX", zip: "77002" },
      taxExempt: true,
      phone,
      amountPaid: 4200,
      householdEmployee: false,
    });
    expect(await factOf(scope, "dependent_care.provider.bright-days")).toMatchObject({
      phone: "832-555-0144",
    });
    expect(
      (await resolveDeep(scope, { payer: { name: "Example Works", phone: payer } })).value,
    ).toEqual({
      payer: { name: "Example Works", phone: "800-555-0177" },
    });
    const facts = await taxFacts.listFacts(scope);
    expect(JSON.stringify(facts)).not.toMatch(PLACEHOLDER_RE);
  });

  it("identity.email and the account's own address, as get-case-state shows it", async () => {
    const scope = await newFiling();
    const tokenizer = await vault.createTokenizer(scope);
    const { authEmail } = await tokenizer.deep({ authEmail: "dana.reyes@example.com" });
    expect(authEmail).toBe("[EMAIL-1]");
    await record(scope, "identity.email", authEmail);
    await record(scope, "identity.spouse.email", authEmail);
    expect((await evaluated(scope)).filingInfo.taxpayerEmail).toBe("dana.reyes@example.com");
    expect(await factOf(scope, "identity.spouse.email")).toBe("dana.reyes@example.com");
  });
});

describe("a contact in a field of another kind", () => {
  it("is refused, and so is another kind in its field", async () => {
    const scope = await newFiling();
    const [phone, email, ssn] = await typed(
      scope,
      "Phone 713-555-0123, email dana@example.com, SSN 666-12-3456",
    );
    const cases: Array<[Record<string, unknown>, string]> = [
      [{ ssn: phone }, "was given as a phone number, so it can't go in ssn"],
      [{ phone: ssn }, "was given as an SSN, so it can't go in phone"],
      [{ phone: email }, "was given as an email address, so it can't go in phone"],
      [{ email: phone }, "was given as a phone number, so it can't go in email"],
    ];
    for (const [input, says] of cases) {
      await expect(resolveDeep(scope, input)).rejects.toThrow(says);
    }
  });

  it("a token copied wrongly is refused, and an address that starts like one is not", async () => {
    const scope = await newFiling();
    for (const value of ["PHONE-1", "[PHONE 1]", "phone 1", "[TEL-1]", "REDACTED"]) {
      await expect(resolveDeep(scope, { phone: value })).rejects.toThrow(
        /not a token from this conversation/,
      );
    }
    const address = { email: "id1@example.com", spouseEmail: "bank2@example.com" };
    expect((await resolveDeep(scope, address)).value).toEqual(address);
  });
});

describe("what a tool gives back", () => {
  it("has the token for the value it was given, in the form it was given", async () => {
    const scope = await newFiling();
    const [phone, email] = await typed(scope, "Cell (713) 555-0123, dana@example.com");
    const { used } = await resolveDeep(scope, { phone, email });
    const out = { text: "713-555-0123 and 1713-555-01234, dana@example.com", 1: "5" };
    expect(await putBack(out, used)).toEqual({
      text: `${phone} and 1713-555-01234, ${email}`,
      1: "5",
    });
  });

  it("covers a number of digits too, in a field not named for one", async () => {
    const scope = await newFiling();
    const [phone] = await typed(scope, "Cell (713) 555-0123");
    const tokenizer = await vault.createTokenizer(scope);
    expect(await tokenizer.deep({ line: 7135550123, wages: 85000 })).toEqual({
      line: phone!.replace("]", "b]"),
      wages: 85000,
    });
  });
});
