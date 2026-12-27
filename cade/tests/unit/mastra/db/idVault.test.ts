import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

/*
 * The vault behind local reading: tokens per filing, stable, never across filings,
 * and resolved to the exact text they replaced. app.db is a throwaway file.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-id-vault-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const vault = await import("../../../../src/mastra/db/idVault");
const { tokensIn, resolveDeep, UnknownTokenError } =
  await import("../../../../src/mastra/redact/idResolve");

/* What a tool is handed for an input that holds tokens. */
type Scope = { userId: string; filingId: string };
const resolve = async (scope: Scope, input: unknown) => (await resolveDeep(scope, input)).value;

const YEAR = 2025;
const theirs = { userId: "other", filingId: crypto.randomUUID() };
const SSN = "666123456";
const SPOUSE_SSN = "666654321";

/* A filing of its own for each test that names a token: its tokens count from 1, whatever ran before. */
const newFiling = async (userId = "owner") => {
  const scope = { userId, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: YEAR });
  return scope;
};

/* A new tokenizer for each call, as each request makes one: what the last one learned comes from the vault. */
const tokenizeText = async (scope: Scope, text: string) =>
  (await vault.createTokenizer(scope)).text(text);
const tokenizeDeep = async <T>(scope: Scope, value: T) =>
  (await vault.createTokenizer(scope)).deep(value);

beforeAll(async () => {
  await filings.createOwnerFiling({ ...theirs, taxYear: YEAR });
});

describe("tokenFor", () => {
  it("gives the same value the same token, and the next value the next number", async () => {
    const mine = await newFiling();
    const first = await vault.tokenFor(mine, "SSN", SSN);
    expect(first).toBe("[SSN-1]");
    expect(await vault.tokenFor(mine, "SSN", SSN)).toBe(first);
    expect(await vault.tokenFor(mine, "SSN", SPOUSE_SSN)).toBe("[SSN-2]");
    expect(await vault.tokenFor(mine, "RTN", "011000015")).toBe("[RTN-1]");
    expect(await resolve(mine, "[SSN-2]")).toBe(SPOUSE_SSN);
  });

  it("keeps a value's first token when it is seen again under another kind", async () => {
    const mine = await newFiling();
    expect(await vault.tokenFor(mine, "SSN", SSN)).toBe("[SSN-1]");
    expect(await vault.tokenFor(mine, "TIN", SSN)).toBe("[SSN-1]");
  });

  it("numbers each filing on its own and never resolves another filing's token", async () => {
    const [mine, other] = [await newFiling(), await newFiling("other")];
    await vault.tokenFor(mine, "SSN", SSN);
    await vault.tokenFor(mine, "SSN", SPOUSE_SSN);
    expect(await vault.tokenFor(other, "SSN", "666111111")).toBe("[SSN-1]");
    expect(await resolve(other, "[SSN-1]")).toBe("666111111");
    await expect(resolve(other, "[SSN-2]")).rejects.toThrow(UnknownTokenError);
    await expect(resolve({ ...mine, userId: "other" }, "[SSN-1]")).rejects.toThrow(
      UnknownTokenError,
    );
  });

  /*
   * A Scope is trusted, as in the rest of app.db: its caller found the filing for
   * that user. This pins what a wrong user id still cannot do in a filing whose
   * owner holds a token of the kind: read it, or take its number.
   */
  it("refuses both lookup and allocation for someone else's filing", async () => {
    const mine = await newFiling();
    await vault.tokenFor(mine, "SSN", SSN);
    const wrong = { ...mine, userId: theirs.userId };
    const before = await vault.allValues(mine);
    await expect(vault.tokenFor(wrong, "SSN", SSN)).rejects.toThrow(/no token stored/);
    await expect(vault.tokenFor(wrong, "SSN", "666213456")).rejects.toThrow(/no token stored/);
    expect(await vault.allValues(wrong)).toEqual([]);
    expect(await vault.allValues(mine)).toEqual(before);
  });

  it("gives every number taken at once its own token", async () => {
    const scope = await newFiling();
    const values = ["666200001", "666200002", "666200003", "666200004"];
    const tokens = await Promise.all(values.map((value) => vault.tokenFor(scope, "SSN", value)));
    expect(new Set(tokens).size).toBe(values.length);
  });

  /* Two tabs, or a chat beside an import: each has read the vault before the other wrote to it. */
  it("gives a value one number when two requests meet it at once in two spellings", async () => {
    const mine = await newFiling();
    const both = [await vault.createTokenizer(mine), await vault.createTokenizer(mine)];
    const texts = await Promise.all([
      both[0].text("Okonedo's SSN is 666-47-3826, his wife's 666-12-3456"),
      both[1].text("SSN 666 12 3456 and SSN 666 47 3826"),
    ]);
    expect(texts[0]).toMatch(/SSN is \[SSN-1\], his wife's \[SSN-2\]$/);
    expect(texts[1]).toBe("SSN [SSN-2b] and SSN [SSN-1b]");
  });

  it("gives one number asked for twice at once one token, and keeps what both calls called it", async () => {
    const scope = await newFiling("at-once");
    const values = Array.from({ length: 60 }, (_, index) => `6662${1000 + (index % 30)}9`);
    const tokens = await Promise.all(
      values.map((value, index) => vault.tokenFor(scope, index < 30 ? "SSN" : "ACCT", value)),
    );
    expect(new Set(tokens).size).toBe(30);
    const all = await vault.allValues(scope);
    expect(all).toHaveLength(30);
    expect(new Set(all.map((entry) => entry.token)).size).toBe(30);
    for (const entry of all) expect([...entry.said].sort()).toEqual(["ACCT", "SSN"]);
  });
});

describe("the tokenizer and resolveDeep", () => {
  it("round-trips a message, giving back each number as it was written", async () => {
    const mine = await newFiling();
    const text = `My wife's SSN is 666-65-4321 and routing number 011000015.`;
    const tokenized = await tokenizeText(mine, text);
    expect(tokenized).toBe(`My wife's SSN is [SSN-1] and routing number [RTN-1].`);
    expect(await resolve(mine, tokenized)).toBe(text);
  });

  it("covers a known number whatever its label says", async () => {
    const mine = await newFiling();
    await vault.tokenFor(mine, "SSN", SSN);
    expect(await tokenizeText(mine, "order 666123456")).toBe("order [SSN-1]");
  });

  it("uses a field's name as the label for a bare value", async () => {
    const out = await tokenizeDeep(await newFiling(), {
      employee: { ssn: "666300001" },
      deposit: { routingNumber: "021000021", accountNumber: "44556677" },
      wages: 123456789,
      note: "box 1 is 52,000.00",
    });
    expect(out).toEqual({
      employee: { ssn: "[SSN-1]" },
      deposit: { routingNumber: "[RTN-1]", accountNumber: "[ACCT-1]" },
      wages: 123456789,
      note: "box 1 is 52,000.00",
    });
  });

  it("covers a bare number in a note when its label comes later in the same payload", async () => {
    const mine = await newFiling();
    const row = { note: "Confirmed 00763218", accountNumber: "00763218" };
    const shown = await tokenizeDeep(mine, row);
    expect(shown.accountNumber).toMatch(/^\[ACCT-\d+\]$/);
    expect(shown.note).toBe("Confirmed " + shown.accountNumber);
    expect(await resolve(mine, shown)).toEqual(row);
  });

  it("gives back the same object when nothing changed", async () => {
    const payload = { facts: [{ key: "identity.occupation", value: "Engineer" }], wages: 52000 };
    expect(await tokenizeDeep(await newFiling(), payload)).toBe(payload);
  });

  it("resolves tokens in nested inputs", async () => {
    const mine = await newFiling();
    const token = await vault.tokenFor(mine, "SSN", SPOUSE_SSN);
    const input = { facts: [{ key: "identity.spouse.ssn", value: token }], n: 3 };
    expect(await resolve(mine, input)).toEqual({
      facts: [{ key: "identity.spouse.ssn", value: SPOUSE_SSN }],
      n: 3,
    });
  });

  it("refuses a token the filing does not hold, naming the token only", async () => {
    const mine = await newFiling();
    await expect(resolve(mine, { value: "[SSN-99]" })).rejects.toThrow(UnknownTokenError);
    await expect(resolve(mine, { value: "[RTN-1]" })).rejects.toThrow(/\[RTN-1\]/);
  });
});

describe("fact keys that hold a TIN come back unchanged", () => {
  const keyed = { userId: "owner", filingId: crypto.randomUUID() };
  beforeAll(async () => {
    await filings.createOwnerFiling({ ...keyed, taxYear: YEAR });
  });

  it.each([
    { payerTin: "12-3456789", factKey: "hsa.tin-123456789.distributions" },
    { payerTin: "666-12-3456", factKey: "self_employment.nec.tin-666-12-3456.form-1" },
    { employer: { ein: "98-7654321" }, factKey: "w2.ein-987654321" },
  ])("%j", async (output) => {
    const shown = await tokenizeDeep(keyed, output);
    expect(JSON.stringify(shown)).not.toMatch(/\d{7}/);
    expect(await resolve(keyed, shown)).toEqual(output);
  });

  it("round-trips dynamic keys and account slugs exactly, including on a cold read", async () => {
    const key = "payer.tin-666-23-1001.1099nec.ab-0123";
    const row = { [key]: { accountNumber: "AB-0123", formId: "ab-0123" } };
    const shown = await tokenizeDeep(keyed, row);
    expect(JSON.stringify(shown)).not.toMatch(/666|0123/);
    expect(tokensIn({ [Object.keys(shown)[0]]: true }).size).toBeGreaterThan(0);
    expect(await resolve(keyed, shown)).toEqual(row);
    const token = await vault.tokenFor(keyed, "SSN", "666-23-1001");
    await expect(resolve(keyed, { [token]: true, "666-23-1001": false })).rejects.toThrow(
      /overwrite/,
    );
    await expect(resolve(keyed, { "[SSN-9999]": false })).rejects.toThrow(UnknownTokenError);
  });

  it("covers numeric ID fields without turning amounts, years or CUSIPs into IDs", async () => {
    const row = {
      facts: [{ key: "identity.ssn", value: 666781234 }],
      deposit: { routingNumber: 888888888, accountNumber: 4208 },
      bond: { box2aCode: "A", box2bUniqueIdentifier: "XZ0042" },
      other: { box2aCode: "C", box2bUniqueIdentifier: "XY0042" },
      year: 2025,
      wages: 666781235,
    };
    expect(await tokenizeDeep(keyed, row)).toEqual({
      ...row,
      facts: [{ key: "identity.ssn", value: expect.stringMatching(/^\[SSN-/) }],
      deposit: {
        routingNumber: expect.stringMatching(/^\[RTN-/),
        accountNumber: expect.stringMatching(/^\[ACCT-/),
      },
      bond: { box2aCode: "A", box2bUniqueIdentifier: expect.stringMatching(/^\[ACCT-/) },
    });
  });

  it("covers a number on file wherever a tool returns it, as the outbound check requires", async () => {
    const mine = await newFiling();
    await tokenizeText(mine, "My account number is 4455667788 and my SSN is 666-12-3456");
    class Row {
      account = "4455667788";
      wages = 85000;
      note = "SSN 666-12-3456";
    }
    const bytes = new Uint8Array([1, 2]);
    const when = new Date("2025-01-02");
    const shown = await tokenizeDeep(mine, {
      account: 4455667788,
      sold: 445566779,
      row: new Row(),
      bytes,
      when,
    });
    expect(shown).toEqual({
      account: "[ACCT-1]",
      sold: 445566779,
      row: { account: "[ACCT-1]", wages: 85000, note: "SSN [SSN-1]" },
      bytes,
      when,
    });
  });

  it("does not let a note that a tool returns say what a number is", async () => {
    const mine = await newFiling();
    await tokenizeText(mine, "my SSN is 666-12-3456");
    await tokenizeDeep(mine, { sourceNote: "The account number is 666-12-3456" });
    expect(await vault.allValues(mine)).toMatchObject([{ token: "[SSN-1]", said: ["SSN"] }]);
    await expect(resolve(mine, { accountNumber: "[SSN-1]" })).rejects.toThrow(/given as an SSN/);
  });

  it("keeps the key's spelling when the number was typed another way first", async () => {
    expect(await tokenizeText(keyed, "The payer's EIN is 12-3456701")).toMatch(/\[EIN-\d+\]$/);
    const output = { factKey: "self_employment.nec.tin-123456701.form-1" };
    const shown = await tokenizeDeep(keyed, output);
    expect(shown.factKey).toMatch(/^self_employment\.nec\.tin-\[EIN-\d+b\]\.form-1$/);
    expect(await resolve(keyed, shown)).toEqual(output);
  });
});

describe("known numbers are matched without a label", () => {
  const known = { userId: "owner", filingId: crypto.randomUUID() };
  beforeAll(async () => {
    await filings.createOwnerFiling({ ...known, taxYear: YEAR });
  });

  it("for an SSN written with other separators", async () => {
    await tokenizeText(known, "my SSN is 666-12-3456");
    expect(await tokenizeText(known, "re: 666\u201312\u20133456")).toBe("re: [SSN-1b]");
  });

  it("for an account number of six digits or more, not a short one", async () => {
    await tokenizeText(known, "routing 021000021 and checking 4455667788");
    expect(await tokenizeText(known, "the 4455667788 one")).toMatch(/\[ACCT-\d+\]/);
    expect(await vault.tokenFor(known, "ACCT", "4455")).toMatch(/\[ACCT-\d+\]/);
    expect(await tokenizeText(known, "box 1 shows 4455 and 2500000")).toBe(
      "box 1 shows 4455 and 2500000",
    );
  });
});

describe("one value written in several ways", () => {
  it("keeps its number, takes a letter, and restores each way as written", async () => {
    const mine = await newFiling();
    const forms = "SSN 666 47 3826, SSN 666-47-3826, spouse 666-22-9518, again 666473826";
    const shown = await tokenizeText(mine, forms);
    expect(shown).toBe("SSN [SSN-1], SSN [SSN-1b], spouse [SSN-2], again [SSN-1c]");
    expect(await resolve(mine, shown)).toBe(forms);
  });

  it("knows a value with half an emoji or a zero byte in it again", async () => {
    const mine = await newFiling();
    for (const value of ["12 Oak\ud83d Street", "14 Elm\0 Street", "16 \ud83c\udf32 Street"]) {
      const token = await vault.tokenFor(mine, "ADDR", value);
      expect(await vault.tokenFor(mine, "ADDR", value)).toBe(token);
    }
    expect((await vault.allValues(mine)).map(({ value }) => value)).toEqual([
      "12 Oak\ufffd Street",
      "14 Elm\ufffd Street",
      "16 \ud83c\udf32 Street",
    ]);
  });

  it("gives calls at the same moment one token for each value", async () => {
    const mine = await newFiling();
    const values = ["666-47-3826", "666 47 3826", "666-22-9518", "666-47-3826", "666-33-1111"];
    const tokens = await Promise.all(values.map((value) => vault.tokenFor(mine, "SSN", value)));
    expect(tokens[3]).toBe(tokens[0]);
    expect(new Set(tokens).size).toBe(4);
    expect(await resolve(mine, tokens)).toEqual(values);
    const held = await vault.allValues(mine);
    expect(held.map(({ token }) => token).sort()).toEqual([...new Set(tokens)].sort());
  });

  it("ties a masked SSN to the full one, and refuses it in a field that files it", async () => {
    const mine = await newFiling();
    expect(await tokenizeText(mine, "RECIPIENT'S TIN: XXX-XX-3826")).toBe(
      "RECIPIENT'S TIN: [SSN-1]",
    );
    await expect(resolve(mine, { employee: { ssn: "[SSN-1]" } })).rejects.toThrow(
      "The document shows only the last four digits of this number, so it can't go in ssn. " +
        "Leave the field out if the tool allows it, or ask the taxpayer for the full number.",
    );
    expect(await tokenizeText(mine, "SSN 666-47-3826")).toBe("SSN [SSN-1b]");
    await expect(resolve(mine, { recipientTin: "[SSN-1]" })).rejects.toThrow(
      "so it can't go in recipientTin. [SSN-1b] is the full number.",
    );
    expect(await resolve(mine, { ssn: "[SSN-1b]", note: "form shows [SSN-1]" })).toEqual({
      ssn: "666-47-3826",
      note: "form shows XXX-XX-3826",
    });
  });

  it("names no full number for a masked SSN that two people's can be", async () => {
    const mine = await newFiling();
    await tokenizeText(mine, "SSN 666-47-3826, spouse's SSN 666-22-3826, form shows XXX-XX-3826");
    await expect(resolve(mine, { spouse: { ssn: "[SSN-3]" } })).rejects.toThrow(
      "or ask the taxpayer for the full number.",
    );
  });
});

describe("a value marked as hard to read", () => {
  it("is refused where a value is stored, and stays in what the model says itself", async () => {
    const mine = await newFiling();
    await tokenizeText(mine, "SSN 666-47-3826, account number 12500");
    for (const input of [
      { ssn: "[SSN-1] (?)" },
      { ssn: "666-47-3826 (?)" },
      { name: "Okonedo (?) Partners LP" },
      { facts: [{ key: "wages.other", value: "[ACCT-1] (?)" }] },
      { facts: [{ key: "w2.box1", value: "142,873.00 (?)" }] },
    ]) {
      await expect(resolve(mine, input)).rejects.toThrow(
        /is marked \(\?\): it was hard to read\. Nothing was done\. Ask the taxpayer/,
      );
    }
    const said = {
      sourceNote: "The scan shows [SSN-1] (?) in box a.",
      detail: "Is box 1 142,873.00 (?), or 742,873.00?",
      ssn: "[SSN-1]",
    };
    expect(await resolve(mine, said)).toEqual({
      ...said,
      sourceNote: "The scan shows 666-47-3826 (?) in box a.",
      ssn: "666-47-3826",
    });
  });
});

describe("resolving a token into a structured field", () => {
  const scope = { userId: "token-types", filingId: crypto.randomUUID() };
  beforeAll(async () => {
    await filings.createOwnerFiling({ ...scope, taxYear: YEAR });
    for (const [kind, value] of [
      ["SSN", "666-21-4555"],
      ["ITIN", "912-70-1234"],
      ["ATIN", "912-93-1234"],
      ["EIN", "12-3456789"],
      ["TIN", "666138888"],
      ["RTN", "011000015"],
      ["ACCT", "00456"],
    ] as const)
      await vault.tokenFor(scope, kind, value);
  });

  it.each([
    { key: "identity.spouse.ssn", value: "[RTN-1]" },
    { employee: { ssn: "[EIN-1]" } },
    { employer: { ein: "[SSN-1]" } },
    { key: "refund_deposit.account_1", value: { accountNumber: "[RTN-1]" } },
    { routingNumber: "[ACCT-1]" },
    { payerTin: "[ACCT-1]" },
    { decisionKey: "decisions.tax_id", decision: "[RTN-1]" },
  ])("rejects incompatible tokens in %j", async (input) => {
    await expect(resolve(scope, input)).rejects.toThrow(
      /^This value was given as an? [A-Za-z ]+, so it can't go in [\w.]+\. Ask the taxpayer/,
    );
  });

  it("accepts compatible person identifiers and generic payer TINs", async () => {
    const input = {
      ssn: ["[ITIN-1]", "[ATIN-1]", "[TIN-1]"],
      payerTin: ["[SSN-1]", "[EIN-1]"],
      routingNumber: "[RTN-1]",
      accountNumber: "[ACCT-1]",
    };
    expect(await resolve(scope, input)).toEqual({
      ssn: ["912-70-1234", "912-93-1234", "666138888"],
      payerTin: ["666-21-4555", "12-3456789"],
      routingNumber: "011000015",
      accountNumber: "00456",
    });
  });

  it("covers old notes while leaving unrelated numbers and currency alone", async () => {
    const ordinary = { wages: 456, description: "00456", note: "Box 1: 00456, paid $00456" };
    expect(await tokenizeDeep(scope, { ...ordinary, sourceNote: "Confirmed 00456" })).toEqual({
      ...ordinary,
      sourceNote: "Confirmed [ACCT-1]",
    });
    expect(await tokenizeText(scope, "Confirmed 00456")).toBe("Confirmed 00456");
  });
});

/*
 * Every tool result and every replayed message goes through a tokenizer, so its
 * cost per string must not depend on how many numbers the filing holds. The
 * payload has the size of a case state: about 11,000 strings.
 */
describe("the cost of tokenizing", () => {
  it("is no more for a value when a page has many", { timeout: 60_000 }, async () => {
    const page = (count: number) =>
      Array.from({ length: count }, (_, index) => `SSN 666-${10 + (index % 80)}-${1000 + index}`);
    const time = async (count: number) => {
      const scope = await newFiling();
      const start = performance.now();
      const text = await tokenizeText(scope, page(count).join("\n"));
      expect(text.split("\n").at(-1)).toBe(`SSN [SSN-${count}]`);
      return (performance.now() - start) / count;
    };
    await time(500);
    expect(await time(5_000)).toBeLessThan(3 * (await time(500)));
  });

  it("does not grow with the number of values in the vault", { timeout: 60_000 }, async () => {
    const payload = {
      forms: Array.from({ length: 40 }, (_form, form) => ({
        formId: `form-${form}`,
        fields: Array.from({ length: 120 }, (_field, line) => ({
          fieldId: `form-${form}.line_${line}`,
          label: `Line ${line} amount of the thing`,
          value: line % 3 ? line * 137.5 : `text value ${line}`,
        })),
      })),
    };
    const millis = async (size: number) => {
      const scope = { userId: `speed-${size}`, filingId: crypto.randomUUID() };
      await filings.createOwnerFiling({ ...scope, taxYear: YEAR });
      for (let index = 0; index < size; index += 1) {
        const value = `666${String(100000 + index * 1009).slice(-6)}`;
        await vault.tokenFor(scope, index % 2 ? "SSN" : "ACCT", value);
      }
      const runs = [];
      for (let run = 0; run < 2; run += 1) {
        const start = performance.now();
        expect(await (await vault.createTokenizer(scope)).deep(payload)).toBe(payload);
        runs.push(performance.now() - start);
      }
      return Math.min(...runs);
    };
    const empty = await millis(0);
    /* One pattern per vault entry per string, as it once was, took over ten times as long at this size. */
    expect(await millis(400)).toBeLessThan(2 * empty + 500);
  });
});

describe("assertNoTokenValue", () => {
  it.each(["[SSN-1]", "[ACCT-12]", "account [RTN-1] at the bank"])(
    "refuses %j, naming the position only",
    (token) => {
      expect(() =>
        vault.assertNoTokenValue("refund_deposit.account_1", { accountNumber: token }),
      ).toThrow(/ID token \(at value\.fields\[0\]\)/);
    },
  );

  /* Only the exact token is refused: these are names, notes and slugs a return really holds. */
  it.each([
    ["666-12-3456"],
    [{ accountNumber: "4455667788" }],
    ["Apt 3"],
    [52000],
    ["US Bank 401(k) Plan"],
    ["Schwab Acct 2"],
    ["First Bank-2 branch"],
    ["See [Box 12] of the W-2"],
    ["[Form 540]"],
    ["EIN 12"],
    ["tin 5"],
    ["Checking acct 42"],
    ["Schedule [CA-540] adjustment"],
    ["ally-bank-2"],
    [{ "ACCT-1": "[SSN-01]" }],
  ])("passes %j", (value) => {
    expect(() => vault.assertNoTokenValue("identity.x", value)).not.toThrow();
    expect(() => vault.assertNoTokenValue("account.ally-bank-2.interest", value)).not.toThrow();
  });
});

describe("storage guards", () => {
  const row = {
    ...theirs,
    id: crypto.randomUUID(),
    taxYear: YEAR,
    category: "identity",
    key: "identity.ssn",
    value: SSN,
  };

  it("rejects a token in a key before any row in a batch is stored", async () => {
    const facts = await import("../../../../src/mastra/db/taxFacts");
    for (const table of ["tax_facts", "assumptions"] as const) {
      await expect(
        facts.recordFacts(
          theirs,
          [row, { ...row, id: crypto.randomUUID(), key: "payer.[SSN-1]" }],
          table,
        ),
      ).rejects.toThrow(vault.TokenInValueError);
      await expect(
        facts.recordFacts(theirs, [{ ...row, value: { "[ACCT-1]": true } }], table),
      ).rejects.toThrow(vault.TokenInValueError);
      expect(await facts.listFacts(theirs, {}, table)).toEqual([]);
    }
    expect(() =>
      vault.assertNoTokenValue("identity.666-22-1010", { "666-31-8742": "[ACCT-1]" }),
    ).toThrow(/^(?!.*666).*ID token/);
  });

  it("rejects unresolved decision keys and references", async () => {
    const decisions = await import("../../../../src/mastra/db/aiDecisions");
    const decision = {
      ...theirs,
      id: crypto.randomUUID(),
      taxYear: YEAR,
      decisionKey: "decisions.status",
      decision: true,
      rationale: "confirmed",
      supportingFactKeys: [],
      confidence: "high" as const,
    };
    await expect(
      decisions.recordDecision(theirs, { ...decision, decisionKey: "decisions.[ACCT-1]" }),
    ).rejects.toThrow(vault.TokenInValueError);
    await expect(
      decisions.recordDecision(theirs, { ...decision, supportingFactKeys: ["payer.[SSN-1]"] }),
    ).rejects.toThrow(vault.TokenInValueError);
    expect(await decisions.listDecisions(theirs)).toEqual([]);
  });

  it("stores keys and values that only resemble a token, facts and decisions alike", async () => {
    const facts = await import("../../../../src/mastra/db/taxFacts");
    const decisions = await import("../../../../src/mastra/db/aiDecisions");
    const scope = { userId: "ordinary", filingId: crypto.randomUUID() };
    await filings.createOwnerFiling({ ...scope, taxYear: YEAR });
    const ordinary = [
      ["account.ally-bank-2.interest", { payerName: "Ally Bank", box1: 120 }],
      ["retirement.us-bank-401-k-plan.code-7-1000000", { payerName: "US Bank 401(k) Plan" }],
      ["interest.payer_1.name", "Chase Savings Acct 123"],
      ["interest.payer_2.name", "First Bank-2 branch"],
      ["k1.footnote", "See [Box 12] of the W-2 and [Form 540]"],
      ["business.name", "EIN 12"],
      ["rental.note", "Paid [Jan 15]"],
    ] as const;
    await facts.recordFacts(
      scope,
      ordinary.map(([key, value]) => ({ ...row, ...scope, id: crypto.randomUUID(), key, value })),
    );
    expect((await facts.listFacts(scope)).map((fact) => [fact.key, fact.value]).sort()).toEqual(
      ordinary.map(([key, value]) => [key, value]).sort(),
    );
    await decisions.recordDecision(scope, {
      ...scope,
      id: crypto.randomUUID(),
      taxYear: YEAR,
      decisionKey: "decisions.acct-2",
      decision: "Schwab Acct 2",
      rationale: "confirmed",
      supportingFactKeys: ["account.ally-bank-2.interest"],
      confidence: "high",
    });
    expect(await decisions.listDecisions(scope)).toMatchObject([{ decision: "Schwab Acct 2" }]);
  });
});

describe("deleting", () => {
  it("drops a filing's vault with the filing", async () => {
    const gone = { userId: "owner", filingId: crypto.randomUUID() };
    await filings.createOwnerFiling({ ...gone, taxYear: 2024 });
    await vault.tokenFor(gone, "SSN", SSN);
    await filings.deleteFilingCascade(gone.filingId);
    expect(await vault.allValues(gone)).toEqual([]);
  });
});
