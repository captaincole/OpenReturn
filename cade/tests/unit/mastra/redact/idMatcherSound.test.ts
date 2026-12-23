import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { findAllIds, maskIds } from "../../../../src/mastra/redact/find";
import { plainText } from "../../../../src/mastra/redact/idText";
import { numbersIn } from "./numbers";

/*
 * What the review of the first matcher checked and found sound. The rework
 * changed how every one of these is decided, so they are pinned here: the
 * usual spellings, what is not an ID, offsets, and values that go through the
 * vault (a throwaway app.db) and come back exactly.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-id-sound-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const vault = await import("../../../../src/mastra/db/idVault");
const { resolveDeep } = await import("../../../../src/mastra/redact/idResolve");

async function freshTokenizer() {
  const scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  return { scope, tokenizer: await vault.createTokenizer(scope) };
}

const kinds = (text: string, context = "") =>
  numbersIn(text, context).map((match) => `${match.kind}:${match.value}`);

describe("common spellings are covered", () => {
  it.each([
    ["My SSN is 666-12-3456", ["SSN:666-12-3456"]],
    ["My SSN is 666123456", ["SSN:666123456"]],
    ["My SSN is 666 12 3456", ["SSN:666 12 3456"]],
    ["My SSN is 666.12.3456", ["SSN:666.12.3456"]],
    ["My SSN is 666–12–3456", ["SSN:666–12–3456"]],
    ["My SSN is 666 - 12 - 3456", ["SSN:666 - 12 - 3456"]],
    ["６６６-１２-３４５６", ["SSN:６６６-１２-３４５６"]],
    ["666123456", ["SSN:666123456"]],
    ["SSN **666-12-3456**", ["SSN:666-12-3456"]],
    ["| SSN | 666-12-3456 |", ["SSN:666-12-3456"]],
    ["SSN,666-12-3456,John", ["SSN:666-12-3456"]],
    ["Jane Doe, 666-12-3456, 85000", ["SSN:666-12-3456"]],
    ["name\tssn\twages\nJane\t666-12-3456\t85000", ["SSN:666-12-3456"]],
    ["ITIN 966-70-1234", ["ITIN:966-70-1234"]],
    ["966-93-1234", ["ATIN:966-93-1234"]],
    ["EIN 12-3456789", ["EIN:12-3456789"]],
    ["EIN 123456789", ["EIN:123456789"]],
    ["12-3456789", ["EIN:12-3456789"]],
    ["Payer's TIN 123456789", ["TIN:123456789"]],
    ["routing 011000015, account 4455667788", ["RTN:011000015", "ACCT:4455667788"]],
    ["011000015 4455667788", ["RTN:011000015", "ACCT:4455667788"]],
    ["⑆011000015⑆ 4455667788⑈ 1001", ["RTN:011000015", "ACCT:4455667788"]],
    [
      "Routing number:\n011000015\nAccount number:\n4455667788",
      ["RTN:011000015", "ACCT:4455667788"],
    ],
    ["account number is CHK-0045-9981", ["ACCT:CHK-0045-9981"]],
    ["brokerage account Z12-345678", ["ACCT:Z12-345678"]],
  ] as Array<[string, string[]]>)("%j", (text, expected) => {
    expect(kinds(text)).toEqual(expected);
  });
  it("a bare reply takes its label from the question", () => {
    expect(kinds("123456789", "What is your employer's EIN?")).toEqual(["EIN:123456789"]);
    expect(kinds("4455667788", "What is your account number?")).toEqual(["ACCT:4455667788"]);
    expect(kinds("12345", "How much interest did the savings account pay?")).toEqual([]);
  });
});

describe("what is not an ID is left alone", () => {
  it.each(
    [
      "wages $85,000.00 and withholding 12000",
      "Oakland, CA 94606-1234",
      "moved 01/02/1980, filed 2024-04-15",
      "CUSIP 037833100",
      "Form 1040 line 35a, Form 8888, box 12a code D",
      "150000000",
      "last four 3456, SSN ***-**-****",
      "I put 15000 into my savings account",
      "the account earned 1234 in interest",
      "account balance 4455667788",
    ].map((text) => [text]),
  )("%j", (text) => {
    expect(numbersIn(text)).toEqual([]);
  });
});

describe("offsets and replacement", () => {
  it("plainText maps one character to one", () => {
    for (const text of [
      "😀 SSN 666–12–3456 😀",
      "ＳＳＮ ６６６１２３４５６",
      "SSN\u00a0666\u00a012\u00a03456",
      "İ ß ǅ ﬁ é",
    ]) {
      expect(plainText(text)).toHaveLength(text.length);
    }
  });
  it("replaces only the matched span, around emoji and other scripts", () => {
    expect(maskIds(["😀 SSN 666-12-3456 😀 straße"]).texts[0]).toBe("😀 SSN [SSN-1] 😀 straße");
    expect(maskIds(["🇺🇸SSN: 666123456"]).texts[0]).toBe("🇺🇸SSN: [SSN-1]");
  });
  it("offsets ignore the context prefix", () => {
    const [ssn, rtn] = numbersIn(
      "666123456 and 011000015",
      "What are your SSN and routing number?",
    );
    expect([ssn.start, ssn.end, rtn.start, rtn.end]).toEqual([0, 9, 14, 23]);
  });
  it("a known value and a new match that overlap merge into one span", () => {
    const known = [{ kind: "ACCT" as const, value: "4455667788" }];
    expect(findAllIds("acct 4455667788-01", known).map((match) => match.value)).toEqual([
      "4455667788-01",
    ]);
  });
  it("maskIds gives one number one token number across the Ask history", () => {
    expect(maskIds(["My SSN is 666-12-3456.", "See 666123456.", "and 666 12 3456?"]).texts).toEqual(
      ["My SSN is [SSN-1].", "See [SSN-1b].", "and [SSN-1c]?"],
    );
  });
});

describe("structured values and keys round-trip", () => {
  it("fact keys the ingest tools build come back exactly", async () => {
    const { scope, tokenizer } = await freshTokenizer();
    const keys = {
      a: "payer.tin-12-3456789.w2g.2025-06-16-120000",
      b: "payer.tin-12-3456789.1099nec.nec-500000",
      c: "payer.tin-12-3456789.1099k.4455667788",
      d: "payer.tin-12-3456789.1099g.unemployment-1200000",
      e: "employer.ein-123456789",
      f: "payer.tin-123456789.distributions.code-7-4455667788",
      g: "account.tin-123456789.hsa_distributions.code-1",
      h: "payer.tin-666-12-3456.1099nec.nec-500000",
    };
    const masked = await tokenizer.deep(keys);
    expect(JSON.stringify(masked)).not.toMatch(/12-3456789|123456789|666-12-3456|4455667788/);
    expect((await resolveDeep(scope, masked)).value).toEqual(keys);
  });
  it("ID fields are covered by name, amounts and other numbers are not", async () => {
    const { tokenizer } = await freshTokenizer();
    const masked = await tokenizer.deep({
      employer: { ein: "12-3456789", address: "1 Main St, Oakland, CA 94606-1234" },
      employee: { ssn: "666-12-3456" },
      boxes: { box1: 85000, box2: 12000.55, code: "A1B2 12345" },
      ssnLast4: "3456",
      phone: "5551234567",
    });
    expect(masked.employer).toEqual({
      ein: "[EIN-1]",
      address: "[ADDR-1], [CITY-1], CA [ZIP-1]",
    });
    expect(masked.employee).toEqual({ ssn: "[SSN-1]" });
    expect(masked.boxes).toEqual({ box1: 85000, box2: 12000.55, code: "A1B2 12345" });
    expect(masked.ssnLast4).toBe("3456");
    expect(masked.phone).toBe("[PHONE-1]");
  });
  it("IDs inside serialized JSON and error text are covered", async () => {
    const { tokenizer } = await freshTokenizer();
    const text = `Invalid input at employee.ssn "666-12-3456"; {"employer":{"ein":"12-3456789"},"accountNumber":"998877","ssn":666123456}`;
    expect(await tokenizer.text(text)).not.toMatch(/666|3456789|998877/);
  });
});
