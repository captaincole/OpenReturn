import { PLACEHOLDER_RE } from "@openreturn/engine";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { VaultEntry } from "../../../../src/mastra/db/idVault";
import type { Page } from "../../../../src/mastra/documents/page";
import rubric from "../../../fixtures/halvorsen_ng_2024/rubric.json";
import traps from "../../../fixtures/halvorsen_ng_2024/traps.json";

/*
 * The 18 synthetic forms of the corpus as PDFs, read and tokenized as an upload
 * is. idMatcherCorpus.test.ts grades the matcher on text that other tools took
 * from them; this grades the whole way from the file to what a model is sent.
 *
 * Each kind the redaction covers has its rows here. A new kind adds its own.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-documents-corpus-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const { allValues, createTokenizer } = await import("../../../../src/mastra/db/idVault");
const { tokenizedPages, withPageTokens } =
  await import("../../../../src/mastra/documents/forModel");
const { layOut } = await import("../../../../src/mastra/documents/layout");
const { readDocument } = await import("../../../../src/mastra/documents/read");

const PDFS = path.resolve(import.meta.dirname, "../../../fixtures/halvorsen_ng_2024/pdfs");
const names = readdirSync(PDFS);

/* The pages as laid out before and after tokens, and the filing's vault, for each file. */
const before = new Map<string, string[]>();
const after = new Map<string, string[]>();
const vaults = new Map<string, VaultEntry[]>();
const again = new Map<string, string[]>();

beforeAll(async () => {
  for (const name of names) {
    const scope = { userId: `owner-${name}`, filingId: crypto.randomUUID() };
    await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
    const bytes = readFileSync(path.join(PDFS, name));
    const read = await readDocument(bytes);
    const shown = await tokenizedPages(await createTokenizer(scope), bytes);
    if ("refused" in read || "refused" in shown) throw new Error(`${name} was refused`);
    before.set(
      name,
      read.pages.map((page) => layOut(page as Page).text),
    );
    const texts = shown.pages.map((page) => page.text);
    after.set(name, texts);
    vaults.set(name, await allValues(scope));
    const later = await createTokenizer(scope);
    again.set(name, await Promise.all(texts.map((text) => later.text(text))));
  }
  /* Two seconds on a free machine, and past the default ten on a busy one. */
}, 60_000);

/* Columns part the words of a value that is one phrase on the page with one space only. */
const plain = (text: string) => text.replace(/\s+/g, " ");
const count = (text: string, value: string) => {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return [...plain(text).matchAll(new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`, "g"))].length;
};
const rowsOf = (bucket: string, types: string[]) =>
  rubric.filter((row) => row.bucket === bucket && types.includes(row.type));
type Row = (typeof rubric)[number];
const pageOf = (pages: Map<string, string[]>, row: Row) => pages.get(row.pdf)![row.page - 1];

const NUMBERS = {
  ssn: 31,
  ein: 14,
  account_num: 16,
  ptin: 1,
  efin: 1,
  nmls: 1,
  policy_num: 1,
  state_id: 1,
};

const CONTACTS = { phone: 13, email: 3, dob: 3 };

describe("the synthetic corpus, from its PDFs", () => {
  it.each(Object.entries({ ...NUMBERS, ...CONTACTS }))("sends no %s (%i rows)", (type, total) => {
    const rows = rowsOf("MUST_REDACT", [type]);
    expect(rows).toHaveLength(total);
    /* On the page before, so that a value the reader lost does not count as covered. */
    const lost = rows.filter((row) => !plain(pageOf(before, row)).includes(row.value));
    const sent = rows.filter((row) => plain(pageOf(after, row)).includes(row.value));
    expect(lost.map((row) => row.id)).toEqual([]);
    expect(sent.map((row) => row.id)).toEqual([]);
  });

  /* The state stays readable. A place name inside a company's or a school's name is the name rules' to hide. */
  it("sends no street, unit, city or ZIP code of an address (34 rows)", () => {
    const rows = rowsOf("MUST_REDACT", ["address"]);
    expect(rows).toHaveLength(34);
    const parts = rows.flatMap((row) => {
      const [street, ...rest] = row.value.split(", ");
      const [, state, zip] = /^([A-Z]{2}) (\d{5})$/.exec(rest.pop()!)!;
      const city = `${rest.pop()!}, ${state}`;
      return [street, ...rest, city, zip].map((part) => ({ row, part }));
    });
    const lost = parts.filter(({ row, part }) => !plain(pageOf(before, row)).includes(part));
    const sent = parts.filter(({ row, part }) => plain(pageOf(after, row)).includes(part));
    expect(lost.map(({ row, part }) => `${row.id} ${part}`)).toEqual([]);
    expect(sent.map(({ row, part }) => `${row.id} ${part}`)).toEqual([]);
  });

  /* The words of a name, an initial and "CPA" apart. A firm's name is not a person's. */
  it("sends no word of a person's name (39 rows)", () => {
    const people = ["Heather K. Whitcomb", "Linnea B. Bjorklund"];
    const rows = [
      ...rowsOf("MUST_REDACT", ["name_primary", "name_spouse", "name_dependent", "signature_name"]),
      ...rowsOf("MUST_REDACT", ["name_third_party"]).filter(({ value }) => people.includes(value)),
    ];
    expect(rows).toHaveLength(39);
    const words = rows.flatMap((row) =>
      (row.value.replace(", CPA", "").match(/[A-Za-z][A-Za-z-]+/g) ?? []).map((word) => ({
        row,
        word,
      })),
    );
    const isOn = (pages: Map<string, string[]>) =>
      words.filter(({ row, word }) => new RegExp(`\\b${word}\\b`, "i").test(pageOf(pages, row)));
    expect(isOn(before)).toHaveLength(words.length);
    expect(isOn(after).map(({ row, word }) => `${row.id} ${word}`)).toEqual([]);
  });

  /* What the return is about stays: the state office that paid a refund, and a job title. */
  it("sends no name of an employer, a payer or a school (19 rows)", () => {
    const people = ["Heather K. Whitcomb", "Linnea B. Bjorklund"];
    const open = ["Centennial State Revenue Office", "Biomedical Device Engineer"];
    const rows = rowsOf("MUST_REDACT", ["name_third_party"]).filter(
      ({ value }) => !people.includes(value) && !open.includes(value),
    );
    expect(rows).toHaveLength(19);
    const isOn = (pages: Map<string, string[]>) =>
      rows.filter((row) => pageOf(pages, row).replace(/\s+/g, " ").includes(row.value));
    expect(isOn(before)).toEqual(rows);
    expect(isOn(after)).toEqual([]);
  });

  it("sends every amount and other value the return needs, as often as the page has it", () => {
    const rows = rowsOf("MUST_NOT_REDACT", ["tax_value", "filing_status", "boilerplate"]);
    const changed = rows.filter((row) => {
      const was = count(pageOf(before, row), row.value);
      return was === 0 || count(pageOf(after, row), row.value) !== was;
    });
    expect(changed.map((row) => row.id)).toEqual([]);
    expect(rows).toHaveLength(77);
  });

  it("sends the public numbers (IRS and SSA phones, OMB and catalog numbers)", () => {
    const whole = (pages: Map<string, string[]>) => [...pages.values()].flat().join("\n");
    const changed = traps.publicNumbers.filter(
      ({ value }) => count(whole(after), value) !== count(whole(before), value),
    );
    expect(changed).toEqual([]);
  });

  /*
   * idMatcherCorpus.test.ts says why three of the ten near misses are hidden. On the page the
   * heads of their columns call two more a number: a transaction's and a policy's.
   */
  it("sends five near misses as they are, and hides the ones that a label calls a number", () => {
    const times = (pages: Map<string, string[]>, core: string) =>
      [...pages.values()].flat().join("\n").split(core).length;
    const sent = traps.nearMisses.filter(({ core }) => times(after, core) === times(before, core));
    expect(traps.nearMisses.every(({ core }) => times(before, core) > 1)).toBe(true);
    expect(sent.map(({ id }) => id)).toEqual([
      "nmt_003",
      "nmt_004",
      "nmt_005",
      "nmt_007",
      "nmt_010",
    ]);
  });

  /* Every word right, but any of them could be a slip: what is mended or hidden for one must not cost an amount. */
  it("sends the same amounts and no number when OCR read the pages", async () => {
    const scanned = new Map<string, string[]>();
    for (const name of names) {
      const scope = { userId: `scan-${name}`, filingId: crypto.randomUUID() };
      await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
      const read = await readDocument(readFileSync(path.join(PDFS, name)));
      const scans = (read as { pages: Page[] }).pages.map((page) => ({
        ...page,
        words: page.words.map((word) => ({ ...word, ocr: true as const })),
      }));
      const shown = await withPageTokens(await createTokenizer(scope), scans);
      scanned.set(
        name,
        shown.map(({ text }) => text),
      );
    }
    const sent = rowsOf("MUST_REDACT", Object.keys(NUMBERS)).filter((row) =>
      plain(pageOf(scanned, row)).includes(row.value),
    );
    const lost = rowsOf("MUST_NOT_REDACT", ["tax_value", "filing_status", "boilerplate"]).filter(
      (row) => count(pageOf(scanned, row), row.value) !== count(pageOf(after, row), row.value),
    );
    expect([sent, lost].map((rows) => rows.map((row) => row.id))).toEqual([[], []]);
  });

  it.each(names)("changes nothing in %s when a later request tokenizes it again", (name) => {
    expect(again.get(name)).toEqual(after.get(name));
  });

  it.each(names)("restores %s to what was read", (name) => {
    const values = new Map(vaults.get(name)!.map(({ token, value }) => [token, value]));
    const restored = after
      .get(name)!
      .map((text) => text.replace(PLACEHOLDER_RE, (token) => values.get(token) ?? token));
    expect(restored.map(plain)).toEqual(before.get(name)!.map(plain));
  });
});
