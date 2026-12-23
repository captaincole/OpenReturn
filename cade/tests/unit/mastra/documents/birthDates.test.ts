import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { pageOf, type Print, scanOf } from "./pages";

/*
 * Birth dates on a page, where the only label may stand at the head of a column,
 * in print so small that its text is wider than the column, with the dates of
 * the coverage beside it. The places on the page tell them apart.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-page-birth-dates-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const { createTokenizer } = await import("../../../../src/mastra/db/idVault");
const { messageText, withPageTokens } = await import("../../../../src/mastra/documents/forModel");

/* The page as the model gets it, and as a later request of the same filing has it. */
async function shown(...lines: Print[]) {
  const scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  const [{ text }] = await withPageTokens(await createTokenizer(scope), [pageOf(lines)]);
  const sent = `[Document "a.pdf", 1 page, read on the user's computer]\n--- Page 1 ---\n${text}`;
  return { text, later: (await messageText(await createTokenizer(scope), sent, "")) === sent };
}
const lineWith = (text: string, word: string) =>
  text
    .split("\n")
    .find((line) => line.includes(word))!
    .trim()
    .split(/ {2,}/);

describe("a table of covered people", () => {
  const LEFT = [58, 216, 310, 410, 500];
  const row = (baseline: number, ...cells: string[]): Print[] =>
    cells.map((cell, index): Print => [LEFT[index], baseline, 10, cell]);
  const page: Print[] = [
    [58, 316, 7, "A. Covered individual name"],
    [216, 316, 7, "B. Covered individual SSN"],
    [316, 312, 7, "C. Covered individual"],
    [326, 320, 7, "date of birth"],
    [412, 316, 7, "D. Coverage start date"],
    [494, 316, 7, "E. Coverage termination date"],
    ...row(344, "DANA REYES", "666-12-3456", "04/12/1982", "01/01/2025", "12/31/2025"),
    ...row(368, "LEE REYES", " ", "11/23/1985", "01/01/2025", "12/31/2025"),
    /* Covered from the day she was born: one date, twice, and only one is a birth date. */
    ...row(392, "EMMA REYES", " ", "03/04/2025", "03/04/2025", "12/31/2025"),
  ];

  it("hides the birth dates of every row, and no date of the coverage", async () => {
    const { text, later } = await shown(...page);
    expect(lineWith(text, "[DOB-1982").slice(-3)).toEqual([
      "[DOB-1982-1]",
      "01/01/2025",
      "12/31/2025",
    ]);
    expect(lineWith(text, "[DOB-1985").slice(-3)).toEqual([
      "[DOB-1985-2]",
      "01/01/2025",
      "12/31/2025",
    ]);
    expect(lineWith(text, "[DOB-2025").slice(-3)).toEqual([
      "[DOB-2025-3]",
      "03/04/2025",
      "12/31/2025",
    ]);
    expect(later).toBe(true);
  });

  it("whose head is wider in small print than its column", async () => {
    const { text, later } = await shown(
      [40, 100, 5, "(c) DOB (if SSN or other TIN is not available)"],
      [160, 100, 5, "(d) Covered all 12 months, start date"],
      [40, 120, 10, "04/12/1982"],
      [160, 120, 10, "01/01/2025"],
      [40, 144, 10, "05/06/2015"],
      [160, 144, 10, "02/01/2025"],
    );
    expect(lineWith(text, "01/01/2025")).toEqual(["[DOB-1982-1]", "01/01/2025"]);
    expect(lineWith(text, "02/01/2025")).toEqual(["[DOB-2015-2]", "02/01/2025"]);
    expect(later).toBe(true);
  });
});

describe("a box", () => {
  it("with month, day and year in cells of their own", async () => {
    const { text } = await shown(
      [40, 100, 7, "Policy start date"],
      [200, 100, 7, "Date of birth (mm dd yyyy)"],
      [40, 114, 10, "01/01/2025"],
      [200, 114, 10, "04"],
      [226, 114, 10, "12"],
      [250, 114, 10, "1982"],
    );
    expect(lineWith(text, "01/01/2025")).toEqual(["01/01/2025", "[DOB-1982-1]"]);
  });

  it("beside a signature and its date", async () => {
    const { text } = await shown(
      [40, 100, 7, "Your date of birth"],
      [200, 100, 7, "Your signature"],
      [400, 100, 7, "Date"],
      [40, 114, 10, "04/12/1982"],
      [200, 114, 10, "Dana Reyes"],
      [400, 114, 10, "02/14/2026"],
    );
    expect(lineWith(text, "02/14/2026")).toEqual([
      "[DOB-1982-1]",
      "[NAME-1] [NAME-2]",
      "02/14/2026",
    ]);
  });

  it("in prose that breaks after the label", async () => {
    const { text } = await shown(
      [40, 100, 9, "The beneficiary of this contract is the owner's minor son Liam (DOB"],
      [40, 111, 9, "05/06/2015), whose share was first set on 07/08/2019 by the owner."],
    );
    expect(text).toContain("[DOB-2015-1]),");
    expect(text).toContain("07/08/2019");
  });
});

describe("a scanned row of a person whose heading is past knowing", () => {
  const scanned = async (...rows: Print[][]) => {
    const scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
    await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
    const [{ text }] = await withPageTokens(await createTokenizer(scope), [scanOf(rows.flat())]);
    return text
      .replace(/ {2,}/g, "  ")
      .split(/\n+/)
      .slice(-rows.length + 1);
  };
  const row = (baseline: number, ...cells: string[]): Print[] =>
    cells.map((cell, index): Print => [[58, 216, 310, 410][index], baseline, 9, cell]);
  const HEAD = row(100, "A. Name", "B. SSN", "C. pos", "D. Coverage start");

  it("has a birth date where it has a name, and an SSN or a later date", async () => {
    const lines = await scanned(
      HEAD,
      row(114, "Okonedo Adeyemi", "666-47-3826", "07/22/1984", "01/01/2025"),
      row(128, "Sade Adeyemi", "", "09/04/2011", "01/01/2025"),
      row(142, "Dana Whitfield", "666-12-3456", "03/15/1982"),
    );
    expect(lines).toEqual([
      expect.stringMatching(/\[SSN-1\] {2}\[DOB-1984-\d\] {2}01\/01\/2025$/),
      expect.stringMatching(/\] {2}\[DOB-2011-\d\] {2}01\/01\/2025$/),
      expect.stringMatching(/\[SSN-2\] {2}\[DOB-1982-\d\]$/),
    ]);
  });

  it("keeps the date of a loan beside its borrower or their number", async () => {
    const [name, number] = await scanned(
      row(100, "BORROWER'S name", "", "3 Mortgage d"),
      row(114, "Okonedo Adeyemi", "", "06/15/2019"),
      row(142, "41-8826073", "666-47-3826", "06/15/2019"),
    );
    expect(name).toMatch(/06\/15\/2019$/);
    expect(number).toMatch(/06\/15\/2019$/);
  });
});
