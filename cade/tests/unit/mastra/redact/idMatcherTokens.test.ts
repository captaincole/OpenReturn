import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { replyContext } from "../../../../src/mastra/redact/idQuestion";
import pages from "../../../fixtures/halvorsen_ng_2024/pages.json";
import { numbersIn as findIds } from "./numbers";

/*
 * Text that holds tokens already. A conversation is tokenized again on every
 * request, so a token must read as a number that is dealt with: its kind word
 * is no label for the next number, and a second pass changes nothing.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-id-tokens-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const { createTokenizer } = await import("../../../../src/mastra/db/idVault");

const newFiling = async () => {
  const scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  return scope;
};

const kinds = (text: string, context = "") =>
  findIds(text, context).map(
    ({ kind, value, explicit }) => `${kind}${explicit ? "" : "?"}:${value}`,
  );

describe("a token is not a label", () => {
  it.each<[string, string, string[]]>([
    ["EIN [EIN-1], wages 85000 9000", "", []],
    ["The EIN is on the W-2. Wages 85000 9000", "", []],
    ["For [SSN-1]: phone 713 555 123", "", []],
    ["[TIN-1] 12000 4500", "", []],
    ["85000 9000", "I recorded [EIN-1]. What were the wages and the withholding?", []],
    ["85000 9000", "I have the EIN. What are boxes 1 and 2?", []],
    ["1250 3400", "Which account paid interest, and how much?", []],
    ["2024 85000", "Your [SSN-1] is on file. Which year and how much?", []],
    /* The next bare number is not called an EIN because the last one was. */
    ["666123456", "I recorded [EIN-1] for Acme. And your own number?", ["SSN?:666123456"]],
    ["322271627", "I saved [RTN-1]. And your spouse's number?", ["SSN?:322271627"]],
    ["666123456", "employer ein-[ein-1] wages", ["SSN?:666123456"]],
    /* A label whose number is a token already does not take the next one in the rows below. */
    ["Policy number\n[ID-1] POL-666-83-2024", "", []],
    ["Account number [ACCT-1]\nFRT-FILE-2024-3829", "", []],
    /* A label of its own still counts, right after a token. */
    ["EIN [EIN-1], SSN 666123456", "", ["SSN:666123456"]],
    ["routing [RTN-1] account number 4455667788", "", ["ACCT:4455667788"]],
  ])("%j after %j", (text, context, expected) => {
    expect(kinds(text, context)).toEqual(expected);
  });

  it("only with a short index: a number in token brackets is a number", () => {
    expect(kinds("my SSN is [SSN-666123456]")).toEqual(["SSN:666123456"]);
    expect(kinds("Acme Corp [EIN-842917463]")).toEqual(["EIN:842917463"]);
    expect(kinds("[SSN-12] and [ACCT-1234]")).toEqual([]);
  });
});

/*
 * Three passes, each with a tokenizer of its own, as three requests make. The
 * first pass learns the numbers; what a later pass still changes is a number
 * learned after it was passed over ("Ref: 666-77-2951", then the same number in
 * a table). From the second on, nothing changes.
 */
describe("tokenizing again", () => {
  /* A name that a page prints before its label is learned late as well: forModel.ts reads a page twice. */
  const numbersIn = (text: string) =>
    (text.match(/\[(?:SSN|ITIN|ATIN|EIN|TIN|RTN|ACCT|ID)-\d+[a-z]*\]/g) ?? []).join(" ");
  const passes = async (texts: string[], contexts: string[] = []) => {
    const scope = await newFiling();
    const out = [texts];
    for (let pass = 1; pass <= 3; pass += 1) {
      const tokenizer = await createTokenizer(scope);
      const next: string[] = [];
      for (const [index, text] of out[pass - 1].entries()) {
        next.push(await tokenizer.text(text, contexts[index]));
      }
      out.push(next);
    }
    return out;
  };

  it.each(Object.keys(pages) as Array<keyof typeof pages>)(
    "changes nothing on the synthetic corpus (%s)",
    async (extraction) => {
      const later: string[] = [];
      for (const [pdf, texts] of Object.entries(pages[extraction])) {
        const [, first, second, third] = await passes(texts);
        expect(third).toEqual(second);
        for (const [page, text] of second.entries()) {
          if (numbersIn(text) !== numbersIn(first[page])) later.push(`${pdf} ${page + 1}`);
        }
      }
      /* The taxpayer's SSN as a check number, and an order reference repeated in a note. */
      expect(later).toEqual(["f1098.pdf 1", "fbrokerage.pdf 2"]);
    },
  );

  it.each([
    "My employer's EIN is 84-2917463, wages and federal withholding 85000 9000",
    "SSN 666-12-3456, spouse 666 98 7654: 850 1250 and 94606-1234",
    "routing 021000021 and checking 4455667788, refund 12000 4500",
    "Policy number POL-666-83-2024, premium 850 1200 300",
    "Payer TIN 12-3456789. Box 1: 1250 Box 4: 125 00 0000",
    "SSN XXX-XX-3826 then 100 250 300",
  ])("changes nothing in %j", async (text) => {
    const [, first, second, third] = await passes([text]);
    expect(second).toEqual(first);
    expect(third).toEqual(first);
    expect(first[0]).not.toBe(text);
  });

  /* A date typed without separators reads like an eight-digit account until the account itself is a token. */
  it.each([
    [
      "Son 01152015, account 4455667788",
      "What's your dependent's date of birth? And your account number?",
      "Son [DOB-2015-1], account [ACCT-1]",
    ],
    [
      "01151980, 4455667788",
      "What are your date of birth and your account number?",
      "[DOB-1980-1], [ACCT-1]",
    ],
    [
      "Daughter 01152015, routing 021000021, account 4455667788",
      "",
      "Daughter 01152015, routing [RTN-1], account [ACCT-1]",
    ],
    ["Chase 10121985", "What's your account number?", "Chase [ACCT-1]"],
  ])("keeps a date beside an account number: %j to %j", async (text, message, shown) => {
    const [, ...later] = await passes([text], [replyContext(message)]);
    expect(later).toEqual([[shown], [shown], [shown]]);
  });

  it("keeps the amounts typed after a tax ID", async () => {
    const [, , , [last]] = await passes([
      "My employer's EIN is 84-2917463, wages and federal withholding 85000 9000",
    ]);
    expect(last).toBe("My employer's EIN is [EIN-1], wages and federal withholding 85000 9000");
  });
});
