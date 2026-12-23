import { existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { VaultEntry } from "../../../../src/mastra/db/idVault";
import { cusipValid } from "../../../../src/mastra/redact/idText";

/*
 * The source documents of the engine's test returns: forms and statements of some
 * fifty layouts, drawn for another purpose. They have no list of what is private, so
 * this looks at what is left: nothing with the form of a tax ID, nothing under a label
 * that names an account or an identifier, and every amount.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-scenario-docs-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const { allValues, createTokenizer } = await import("../../../../src/mastra/db/idVault");
const { messageText, withPageTokens } = await import("../../../../src/mastra/documents/forModel");
const { layOut } = await import("../../../../src/mastra/documents/layout");
const { readDocument } = await import("../../../../src/mastra/documents/read");

const SCENARIOS = path.resolve(import.meta.dirname, "../../../../../engine/tests/scenarios");
/* "03-first-platypus-1099-int.pdf". The returns made of them have other names, and are the IRS's and the states' own forms. */
const SOURCE = /^\d\d-(?!.*(?:1040|540|cover)).*\.pdf$/;
const files = readdirSync(SCENARIOS)
  .filter((name) => name !== "synthetic")
  .map((name) => path.join(SCENARIOS, name, "docs"))
  .filter((docs) => existsSync(docs))
  .flatMap((docs) =>
    readdirSync(docs)
      .filter((file) => SOURCE.test(file))
      .map((file) => path.join(docs, file)),
  );

interface Shown {
  file: string;
  page: number;
  before: string;
  after: string;
  /* As the requests after the first one send it. */
  again: string;
}
const pages: Shown[] = [];
const taken: Array<VaultEntry & { file: string }> = [];
const refused: string[] = [];

beforeAll(async () => {
  for (const file of files) {
    const scope = { userId: `owner-${file}`, filingId: crypto.randomUUID() };
    await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
    const read = await readDocument(readFileSync(file));
    if ("refused" in read) throw new Error(`${file} was refused`);
    const shown = await withPageTokens(await createTokenizer(scope), read.pages);
    const name = `${path.basename(path.dirname(path.dirname(file)))}/${path.basename(file)}`;
    const later = await createTokenizer(scope);
    const first = `[Document "${path.basename(file)}", 1 page, read on the user's computer]\n`;
    for (const [index, page] of read.pages.entries()) {
      if ("refused" in page) {
        refused.push(`${name} ${page.number}`);
        continue;
      }
      const [before, after] = [layOut(page).text, shown[index].text];
      const again = (await messageText(later, first + after, "")).slice(first.length);
      pages.push({ file: name, page: page.number, before, after, again });
    }
    taken.push(...(await allValues(scope)).map((entry) => ({ ...entry, file: name })));
  }
}, 120_000);

const matches = (pattern: RegExp, text: string) => [...text.matchAll(pattern)].map(([all]) => all);
const inPages = (of: (page: Shown) => string[]) =>
  pages.flatMap((page) => of(page).map((what) => `${page.file} ${page.page}: ${what}`));

/* Dollars and cents, or grouped in thousands. */
const AMOUNT =
  /(?<![\w.,-])\$?\(?\d{1,3}(?:,\d{3})*(?:\.\d{2})(?![\d-])|(?<![\w.,-])\$?\d{1,3}(?:,\d{3})+(?![\d-])/g;

describe("the engine's source documents", () => {
  it("are read, in many layouts", () => {
    expect(files.length).toBeGreaterThan(90);
    expect(refused).toEqual([]);
  });

  it("send nothing with the form of a tax ID, but for a CUSIP", () => {
    const TAX_ID =
      /(?<![\d$,.-])(?:\d{3}[- ]\d{2}[- ]\d{4}|\d{2}-\d{7}|\d{9}|[*Xx]{3}-[*Xx]{2}-\d{4})(?![\d,.-])/g;
    const left = inPages(({ after }) =>
      matches(TAX_ID, after).filter((number) => !cusipValid(number)),
    );
    expect(left).toEqual([]);
  });

  it("send no number after a label that names one", () => {
    const LABELED =
      /(?<![\w-])(?:(?:account|acct|policy|control|loan|contract|certificate|claim|member|routing|state) (?:number|no\.|id|#)|state id|tax id|ein|tin|ssn)(?: \([^)\n]*\))?(?:[:#] {0,3}| {1,3})(?=\S*\d{3})[A-Z\d][\w-]*/gi;
    expect(inPages(({ after }) => matches(LABELED, after))).toEqual([]);
  });

  it("send every amount", () => {
    const lost = inPages(({ before, after }) => {
      const kept = matches(AMOUNT, after);
      return matches(AMOUNT, before).filter((amount) => {
        const at = kept.indexOf(amount);
        if (at >= 0) kept.splice(at, 1);
        return at < 0;
      });
    });
    expect(lost).toEqual([]);
  });

  it("are the same in every later request", () => {
    expect(inPages(({ after, again }) => (again === after ? [] : [again]))).toEqual([]);
  });

  it("have no amount, date or year among what was taken", () => {
    const PLAIN =
      /^(?:\$.*|[\d,]+\.\d{2}|\d{1,3}(?:,\d{3})+|\d{1,2}\/\d{1,2}\/\d{2,4}|(?:19|20)\d{2})$/;
    expect(taken.filter(({ value }) => PLAIN.test(value))).toEqual([]);
    expect(taken.length).toBeGreaterThan(200);
  });
});
