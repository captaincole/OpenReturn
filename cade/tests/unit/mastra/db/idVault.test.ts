import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

/*
 * The vault behind REDACT_IDS: tokens per filing, stable, never across filings,
 * and resolved to the exact text they replaced. app.db is a throwaway file.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-id-vault-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const vault = await import("../../../../src/mastra/db/idVault");

const YEAR = 2025;
const mine = { userId: "owner", filingId: crypto.randomUUID() };
const theirs = { userId: "other", filingId: crypto.randomUUID() };
const SSN = "666123456";
const SPOUSE_SSN = "666654321";

beforeAll(async () => {
  await filings.createOwnerFiling({ ...mine, taxYear: YEAR });
  await filings.createOwnerFiling({ ...theirs, taxYear: YEAR });
});

describe("tokenFor and valueFor", () => {
  it("gives the same value the same token, and the next value the next number", async () => {
    const first = await vault.tokenFor(mine, "SSN", SSN);
    expect(first).toBe("[SSN-1]");
    expect(await vault.tokenFor(mine, "SSN", SSN)).toBe(first);
    expect(await vault.tokenFor(mine, "SSN", SPOUSE_SSN)).toBe("[SSN-2]");
    expect(await vault.tokenFor(mine, "RTN", "011000015")).toBe("[RTN-1]");
    expect(await vault.valueFor(mine, "[SSN-2]")).toBe(SPOUSE_SSN);
  });

  it("keeps a value's first token when it is seen again under another kind", async () => {
    expect(await vault.tokenFor(mine, "TIN", SSN)).toBe("[SSN-1]");
  });

  it("numbers each filing on its own and never resolves another filing's token", async () => {
    expect(await vault.tokenFor(theirs, "SSN", "666111111")).toBe("[SSN-1]");
    expect(await vault.valueFor(theirs, "[SSN-1]")).toBe("666111111");
    expect(await vault.valueFor(theirs, "[SSN-2]")).toBeUndefined();
    expect(await vault.valueFor({ ...mine, userId: "other" }, "[SSN-1]")).toBeUndefined();
  });

  it("gives every number taken at once its own token", async () => {
    const scope = { userId: "owner", filingId: mine.filingId };
    const values = ["666200001", "666200002", "666200003", "666200004"];
    const tokens = await Promise.all(values.map((value) => vault.tokenFor(scope, "SSN", value)));
    expect(new Set(tokens).size).toBe(values.length);
  });
});

describe("tokenizeText and resolveDeep", () => {
  it("round-trips a message, giving back each number as it was written", async () => {
    const text = `My wife's SSN is 666-65-4321 and routing number 011000015.`;
    const tokenized = await vault.tokenizeText(mine, text);
    expect(tokenized).toBe(`My wife's SSN is [SSN-7] and routing number [RTN-1].`);
    expect(await vault.resolveDeep(mine, tokenized)).toBe(text);
  });

  it("covers a known number whatever its label says", async () => {
    expect(await vault.tokenizeText(mine, "order 666123456")).toBe("order [SSN-1]");
  });

  it("uses a field's name as the label for a bare value", async () => {
    const out = await vault.tokenizeDeep(mine, {
      employee: { ssn: "666300001" },
      deposit: { routingNumber: "021000021", accountNumber: "44556677" },
      wages: 123456789,
      note: "box 1 is 52,000.00",
    });
    expect(out).toEqual({
      employee: { ssn: "[SSN-8]" },
      deposit: { routingNumber: "[RTN-2]", accountNumber: "[ACCT-1]" },
      wages: 123456789,
      note: "box 1 is 52,000.00",
    });
  });

  it("gives back the same object when nothing changed", async () => {
    const payload = { facts: [{ key: "identity.first_name", value: "Alex" }], wages: 52000 };
    expect(await vault.tokenizeDeep(mine, payload)).toBe(payload);
  });

  it("resolves tokens in nested inputs", async () => {
    const input = { facts: [{ key: "identity.spouse.ssn", value: "[SSN-2]" }], n: 3 };
    expect(await vault.resolveDeep(mine, input)).toEqual({
      facts: [{ key: "identity.spouse.ssn", value: SPOUSE_SSN }],
      n: 3,
    });
  });

  it("refuses a token the filing does not hold, naming the token only", async () => {
    await expect(vault.resolveDeep(mine, { value: "[SSN-99]" })).rejects.toThrow(
      vault.UnknownTokenError,
    );
    await expect(vault.resolveDeep(theirs, { value: "[RTN-1]" })).rejects.toThrow(/\[RTN-1\]/);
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
    const shown = await vault.tokenizeDeep(keyed, output);
    expect(JSON.stringify(shown)).not.toMatch(/\d{7}/);
    expect(await vault.resolveDeep(keyed, shown)).toEqual(output);
  });

  it("keeps the key's spelling when the number was typed another way first", async () => {
    expect(await vault.tokenizeText(keyed, "The payer's EIN is 12-3456789")).toMatch(
      /\[EIN-\d+\]$/,
    );
    const output = { factKey: "self_employment.nec.tin-123456789.form-1" };
    const shown = await vault.tokenizeDeep(keyed, output);
    expect(shown.factKey).toMatch(/^self_employment\.nec\.tin-\[(EIN|TIN)-\d+\]\.form-1$/);
    expect(await vault.resolveDeep(keyed, shown)).toEqual(output);
  });
});

describe("known numbers are matched without a label", () => {
  const known = { userId: "owner", filingId: crypto.randomUUID() };
  beforeAll(async () => {
    await filings.createOwnerFiling({ ...known, taxYear: YEAR });
  });

  it("for an SSN written with other separators", async () => {
    await vault.tokenizeText(known, "my SSN is 666-12-3456");
    expect(await vault.tokenizeText(known, "re: 666\u201312\u20133456")).toMatch(
      /^re: \[SSN-\d+\]$/,
    );
  });

  it("for an account number of six digits or more, not a short one", async () => {
    await vault.tokenizeText(known, "routing 021000021 and checking 4455667788");
    expect(await vault.tokenizeText(known, "the 4455667788 one")).toMatch(/\[ACCT-\d+\]/);
    expect(await vault.tokenFor(known, "ACCT", "4455")).toMatch(/\[ACCT-\d+\]/);
    expect(await vault.tokenizeText(known, "box 1 shows 4455 and 2500000")).toBe(
      "box 1 shows 4455 and 2500000",
    );
  });
});

describe("assertNoTokenValue", () => {
  it.each(["[SSN-1]", "ACCT-1", "[ACCT-01]", "[acct-1]", "[ACCT 1]", "ACCT_1"])(
    "refuses %j, naming the key and path only",
    (token) => {
      expect(() =>
        vault.assertNoTokenValue("refund_deposit.account_1", { accountNumber: token }),
      ).toThrow(/refund_deposit\.account_1: .*value\.accountNumber/);
    },
  );

  it.each([["666-12-3456"], [{ accountNumber: "4455667788" }], ["Apt 3"], [52000]])(
    "passes %j",
    (value) => {
      expect(() => vault.assertNoTokenValue("identity.x", value)).not.toThrow();
    },
  );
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
