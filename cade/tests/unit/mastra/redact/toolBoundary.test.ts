import { RequestContext } from "@mastra/core/request-context";
import { PLACEHOLDER_RE } from "@openreturn/engine";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

/*
 * Cade's real tools as the agent holds them: behind the ID-token wrapper. What
 * goes in is what the model writes (tokens); what is stored must be the real
 * number, in every column; what comes back, as a result or as an error, must
 * hold tokens only and still say what the tool said. Throwaway databases.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-tool-boundary-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DECISION_REVIEW = "off";

const filings = await import("../../../../src/mastra/db/filings");
const vault = await import("../../../../src/mastra/db/idVault");
const taxFacts = await import("../../../../src/mastra/db/taxFacts");
const { getAppDb } = await import("../../../../src/mastra/db/appDb");
const { withIdTokens } = await import("../../../../src/mastra/redact/withIdTokens");
const { recordTaxFacts } = await import("../../../../src/mastra/tools/core/taxFacts");
const { recordAIDecision } = await import("../../../../src/mastra/tools/core/aiDecisions");

type Scope = { userId: string; filingId: string };

async function newFiling(): Promise<Scope> {
  const scope = {
    userId: `owner-${crypto.randomUUID().slice(0, 8)}`,
    filingId: crypto.randomUUID(),
  };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  return scope;
}

type Execute = (input: unknown, context: unknown) => Promise<unknown>;
function call(tool: { id: string }, scope: Scope, input: unknown) {
  const wrapped = withIdTokens(tool) as { id: string; execute?: Execute };
  return wrapped.execute!(input, {
    requestContext: new RequestContext([
      ["userId", scope.userId],
      ["userEmail", `${scope.userId}@example.test`],
    ]),
  });
}

const fact = (key: string, value: unknown, sourceNote = "said in chat") => ({
  category: "other",
  key,
  value,
  sourceNote,
});
const record = (scope: Scope, ...facts: Array<ReturnType<typeof fact>>) =>
  call(recordTaxFacts, scope, { year: 2025, facts });

/* Every column of every row the tools wrote for a filing, as one text. */
async function stored(scope: Scope): Promise<string> {
  const rows = await Promise.all(
    ["tax_facts", "assumptions", "ai_decisions"].map((table) =>
      getAppDb().execute({
        sql: `SELECT * FROM ${table} WHERE filing_id = ?`,
        args: [scope.filingId],
      }),
    ),
  );
  return JSON.stringify(rows.map((result) => result.rows));
}
const ANY_TOKEN = new RegExp(PLACEHOLDER_RE.source);

afterEach(() => delete process.env.REDACT_IDS);

describe("a tool's own error reaches the model", () => {
  it.each([
    {
      name: "too many facts: split the call",
      facts: [0, 1, 2, 3, 4, 5].map((index) => fact(`other.note_${index}`, "x")),
      says: "record-tax-facts takes 1 to 5 facts; got 6. Nothing was recorded. Split the facts into calls of 5 or fewer.",
    },
    {
      name: "an SSN with a digit missing: ask the user",
      facts: [fact("identity.ssn", "666-45-678")],
      says: "identity.ssn must be a Social Security number of 9 digits. Nothing was recorded. Ask the user for the number; never record a placeholder or an example.",
    },
    {
      name: "a document the return must include: call attach-document",
      facts: [fact("attachment.form_8332", "doc-1")],
      says: "Call attach-document with the key",
    },
  ])("$name", async ({ facts, says }) => {
    process.env.REDACT_IDS = "1";
    const scope = await newFiling();
    await expect(record(scope, ...facts)).rejects.toThrow(says);
  });

  it("with the number it was given as the token the model passed", async () => {
    process.env.REDACT_IDS = "1";
    const scope = await newFiling();
    /* One digit short, so the tool refuses it. It was written with dashes: a token for that spelling. */
    const token = await vault.tokenFor(scope, "SSN", "666-45-678");
    const error = (await record(scope, fact("identity.ssn", token)).catch(
      (thrown: unknown) => thrown,
    )) as Error;
    expect(error.message).toContain("must be a Social Security number of 9 digits");
    expect(`${error.message} ${error.stack} ${String(error.cause)}`).not.toContain("666-45-678");
  });

  it("and so does the input check's echo of the call: tokens, also for a short account number", async () => {
    process.env.REDACT_IDS = "1";
    const scope = await newFiling();
    const ssn = await vault.tokenFor(scope, "SSN", "666-12-3456");
    const short = await vault.tokenFor(scope, "ACCT", "00456");
    /* The echo is cut after a few hundred characters: both numbers are in the first fact. */
    const bad = {
      ...fact("refund.note", { ssn, accountNumber: short }),
      category: "not-a-category",
    };
    const out = JSON.stringify(await record(scope, bad));
    expect(out).toContain("validation failed");
    expect(out).toContain(ssn);
    expect(out).toContain(short);
    expect(out).not.toMatch(/666-12-3456|00456/);
  });
});

describe("the wrapper's own refusals", () => {
  it("come before the tool runs, name no number, and store nothing", async () => {
    process.env.REDACT_IDS = "1";
    const scope = await newFiling();
    const routing = await vault.tokenFor(scope, "RTN", "011000015");
    const ssn = await vault.tokenFor(scope, "SSN", "666-12-3456");
    await expect(record(scope, fact("identity.ssn", routing))).rejects.toThrow(
      "This value was given as a routing number, so it can't go in identity.ssn. " +
        "Ask the taxpayer to confirm what it is.",
    );
    await expect(record(scope, fact("identity.ssn", "[SSN-77]"))).rejects.toThrow(
      "Unknown ID token [SSN-77]. Pass a token exactly as it appeared in the conversation.",
    );
    /* A long run of digits in brackets is not repeated: it could be a number. */
    await expect(record(scope, fact("identity.ssn", "[SSN-666123456]"))).rejects.toThrow(
      /^Unknown ID token\. Pass/,
    );
    /* Two names for one field after the swap would lose one of them. */
    await expect(
      record(scope, fact("identity.note", { [ssn]: 1, "666-12-3456": 2 })),
    ).rejects.toThrow("ID substitution would overwrite a field. Use distinct keys.");
    expect(await taxFacts.listFacts(scope)).toEqual([]);
  });
});

describe("what the tools store", () => {
  it("is the number as the taxpayer wrote it, and the model gets its token back", async () => {
    process.env.REDACT_IDS = "1";
    const scope = await newFiling();
    const shown = await (await vault.createTokenizer(scope)).text("My wife's SSN is 666-65-4321");
    const token = shown.match(ANY_TOKEN)![0];
    await record(scope, { ...fact("identity.spouse.ssn", token), category: "identity" });
    const [row] = await taxFacts.listFacts(scope);
    expect(row.value).toBe("666-65-4321");
    const tokenizer = await vault.createTokenizer(scope);
    expect(await tokenizer.deep({ facts: [{ key: row.key, value: row.value }] })).toEqual({
      facts: [{ key: "identity.spouse.ssn", value: token }],
    });
  });

  it("holds no token in any column: a short account number in a note is stored as the number", async () => {
    process.env.REDACT_IDS = "1";
    const scope = await newFiling();
    const short = await vault.tokenFor(scope, "ACCT", "00456");
    const routing = await vault.tokenFor(scope, "RTN", "011000015");
    const account = { routingNumber: routing, accountNumber: short, accountType: "checking" };
    const recorded = await record(
      scope,
      fact("refund_deposit.account_1", account, `Taxpayer confirmed account ${short} in chat`),
    );
    const decided = await call(recordAIDecision, scope, {
      year: 2025,
      decisionKey: "decisions.refund_account",
      decision: "checking",
      rationale: `Taxpayer chose account ${short}`,
      supportingFactKeys: ["refund_deposit.account_1"],
      confidence: "high",
      dissentingConsiderations: `none for ${short}`,
      sourceNote: `chat about ${short}`,
    });
    const rows = await stored(scope);
    expect(rows).not.toMatch(ANY_TOKEN);
    expect(rows).toContain("Taxpayer confirmed account 00456 in chat");
    expect(rows).toContain("Taxpayer chose account 00456");
    expect(rows).toContain("none for 00456");
    expect(rows).toContain("chat about 00456");
    expect(JSON.stringify([recorded, decided])).not.toContain("00456");
    /* Read back for the model, the note's short number is a token again (db/idVault.test.ts pins the rule). */
    const [row] = await taxFacts.listFacts(scope);
    const tokenizer = await vault.createTokenizer(scope);
    expect(await tokenizer.deep({ value: row.value, sourceNote: row.sourceNote })).toEqual({
      value: account,
      sourceNote: `Taxpayer confirmed account ${short} in chat`,
    });
  });

  it("with REDACT_IDS off, still resolves a token left in an old thread, and gives numbers back", async () => {
    const scope = await newFiling();
    const token = await vault.tokenFor(scope, "SSN", "666-12-3456");
    process.env.REDACT_IDS = "0";
    const out = await record(scope, {
      ...fact("identity.ssn", token, `was ${token}`),
      category: "identity",
    });
    expect(JSON.stringify(out)).not.toMatch(ANY_TOKEN);
    expect(await taxFacts.listFacts(scope)).toMatchObject([
      { value: "666-12-3456", sourceNote: "was 666-12-3456" },
    ]);
  });
});

/* The wrapper has no rule of its own about `year`: the answer is the tool's, flag on or off. */
describe("a call for another tax year", () => {
  it("gets the same answer with REDACT_IDS on and off", async () => {
    const scope = await newFiling();
    const outcome = (flag: string) => {
      process.env.REDACT_IDS = flag;
      return call(recordTaxFacts, scope, {
        year: 2024,
        facts: [fact("identity.note", "Pat")],
      }).then(
        () => "recorded",
        (error: Error) => `refused: ${error.message}`,
      );
    };
    expect(await outcome("1")).toBe(await outcome("0"));
  });
});

/*
 * A model that copies a token wrongly writes something no guard for real tokens
 * catches, and the return would print it: "ACCOUNT-1" as the account number of
 * a refund. In a field that holds an ID such a value is never the ID.
 */
describe("a miscopied token in a field that holds an ID", () => {
  const refund = (accountNumber: unknown, routingNumber: unknown = "011000015") =>
    fact("refund_deposit.account_1", { routingNumber, accountNumber, accountType: "checking" });
  const notAToken = (field: string) =>
    `The value for ${field} is not a token from this conversation. Nothing was done. ` +
    `Pass the token exactly as it was shown, brackets included, or ask the taxpayer for the value.`;

  it.each([
    "[ACCOUNT-1]",
    "[ROUTING-1]",
    "[CHECKING-1]",
    "[BANK ACCOUNT-1]",
    "[ACCTNUM-1]",
    "[ACCT-1abc]",
    "[ACCT-one]",
    "[ACCT-01]",
    "[acct-1]",
    "[SSN #1]",
    "[SSN:1]",
    "[A C C T-1]",
    "[REDACTED]",
    "REDACTED",
    "[SSN]",
    "ACCT#1",
    "ACCT-1",
    "acct 12",
    "Account",
  ])("refuses %j as an account number and stores nothing", async (copy) => {
    process.env.REDACT_IDS = "1";
    const scope = await newFiling();
    await expect(record(scope, refund(copy))).rejects.toThrow(notAToken("accountNumber"));
    expect(await taxFacts.listFacts(scope)).toEqual([]);
  });

  it("names the field, also a fact that is the ID itself, and one beside a real token", async () => {
    process.env.REDACT_IDS = "1";
    const scope = await newFiling();
    const account = await vault.tokenFor(scope, "ACCT", "4455667788");
    await expect(record(scope, fact("identity.ssn", "[SSN]"))).rejects.toThrow(
      notAToken("identity.ssn"),
    );
    await expect(record(scope, refund(account, "[RTN]"))).rejects.toThrow(
      notAToken("routingNumber"),
    );
    await expect(record(scope, refund(`${account} [ACCT]`))).rejects.toThrow(
      notAToken("accountNumber"),
    );
    expect(await taxFacts.listFacts(scope)).toEqual([]);
  });

  it("takes a real token and an account number as it is written", async () => {
    process.env.REDACT_IDS = "1";
    const scope = await newFiling();
    const account = await vault.tokenFor(scope, "ACCT", "AB-0123");
    await record(
      scope,
      refund(account),
      fact("refund_deposit.account_2", refund("ACCT-4471").value),
    );
    const numbers = (await taxFacts.listFacts(scope)).map(
      (row) => (row.value as { accountNumber: string }).accountNumber,
    );
    expect(numbers.sort()).toEqual(["AB-0123", "ACCT-4471"]);
  });

  /* Printed on Schedule B, and under a key of its own the same interest would count twice. */
  it("refuses one in any other field, a key or a note", async () => {
    process.env.REDACT_IDS = "1";
    const scope = await newFiling();
    const payer = await vault.tokenFor(scope, "ORG", "Okonedo Adeyemi Savings Bank");
    expect(payer).toBe("[ORG-1]");
    for (const copy of ["[ORG-1", "ORG-1]", "ORG-1", "[org-1]", "[ORG 1]", "(ORG-1)", "[PAYER-1]"])
      for (const value of [copy, { name: copy }, { payerSlug: copy }, [copy]])
        await expect(record(scope, fact("interest.first", value))).rejects.toThrow(
          "is not a token from this conversation",
        );
    for (const each of [
      fact("account.[org-1].interest", 12),
      fact("interest.first", { "[ORG-1": 12 }),
      fact("interest.note", "From [ORG-1, and [SSN-01]"),
    ])
      await expect(record(scope, each)).rejects.toThrow("is not a token from this conversation");
    expect(await taxFacts.listFacts(scope)).toEqual([]);
  });

  /* Brackets and kind words are ordinary in names, notes and keys. */
  it("leaves such text alone everywhere else", async () => {
    process.env.REDACT_IDS = "1";
    const scope = await newFiling();
    const said = {
      "investment.payer_name": "Schwab Acct 2",
      "k1.footnote": "See [Box 12] of the W-2",
      "state.form_note": "[Form 540]",
      "business.name": "EIN 12",
      "refund.note": "ID 2 [Form 540, 2025-12] and [ACCOUNT-1] of [ID cards]",
    };
    await record(scope, ...Object.entries(said).map(([key, value]) => fact(key, value)));
    const rows = await taxFacts.listFacts(scope);
    expect(Object.fromEntries(rows.map((row) => [row.key, row.value]))).toEqual(said);
  });

  it("with REDACT_IDS off, checks only a call that holds a token of the filing", async () => {
    const scope = await newFiling();
    const account = await vault.tokenFor(scope, "ACCT", "4455667788");
    process.env.REDACT_IDS = "0";
    await expect(record(scope, refund(account, "[ROUTING-1]"))).rejects.toThrow(
      notAToken("routingNumber"),
    );
    /* No token in the call: the wrapper stays out of the way, as before the feature. */
    await record(scope, refund("[ACCOUNT-1]"));
    expect(await taxFacts.listFacts(scope)).toMatchObject([
      { value: { accountNumber: "[ACCOUNT-1]" } },
    ]);
  });
});
