import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { pageOf, type Print } from "./pages";

/*
 * Numbers that a form names in its own way: in a box, a column, a cell or a line of
 * its small print. Each row is a page drawn by hand, and what of it a model sees.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-printed-ids-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const { allValues, createTokenizer } = await import("../../../../src/mastra/db/idVault");
const { withPageTokens } = await import("../../../../src/mastra/documents/forModel");

/* The page's text with one space for many, and what each token stands for, in the order of the text. */
async function shown(lines: Print[]) {
  const scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  const [{ text }] = await withPageTokens(await createTokenizer(scope), [pageOf(lines)]);
  const values = new Map((await allValues(scope)).map(({ token, value }) => [token, value]));
  const taken = (text.match(/\[[A-Z]+-\d+[a-z]*\]/g) ?? []).map(
    (token) => `${token.slice(1).split("-")[0]} ${values.get(token)!.replace(/\s+/g, " ")}`,
  );
  return { text: text.replace(/\s+/g, " ").trim(), taken };
}

const under = (label: string, ...values: string[]): Print[] => [
  [40, 100, 6, label],
  ...values.map((value, index): Print => [42, 112 + 12 * index, 9, value]),
];

describe("a number in a box", () => {
  it.each([
    ["7 List account number(s) here (optional)", "HC-CLM-2024-007361", "ACCT HC-CLM-2024-007361"],
    ["Requester's vendor number", "V-884201", "ID V-884201"],
    ["Escrow or closing file number", "ESC-2024-48817", "ID ESC-2024-48817"],
    ["15 State Employer's state ID number", "NC NC-984-29173", "ID NC-984-29173"],
    ["State/Payer's state no.", "WI / 27-184-6193", "ID 27-184-6193"],
    ["CA State Tax ID", "800-457-1063", "ID 800-457-1063"],
    ["AE ID", "AE-20417", "ID AE-20417"],
    ["Personal identification number (PIN)", "48213", "ID 48213"],
    ["Vehicle identification number (VIN)", "1FTFW1ET5DFC10312", "ID 1FTFW1ET5DFC10312"],
    ["Share register no.", "FL-20931", "ID FL-20931"],
    [
      "Account number (see instructions)",
      "IT00 X000 0000 0000 0000 0089 38",
      "ACCT IT00 X000 0000 0000 0000 0089 38",
    ],
  ])("is covered under %s", async (label, value, taken) => {
    const page = await shown(under(label, value));
    expect(page.taken).toEqual([taken]);
    expect(page.text).toMatch(/\]$/);
  });

  it("is an SSN with its letter on an SSA-1099, not an identifier of its own", async () => {
    const page = await shown(
      under("Box 8. Claim Number (Use this to contact SSA.)", "666-47-3826A"),
    );
    expect(page.taken).toEqual(["SSN 666-47-3826"]);
    expect(page.text).toMatch(/ \[SSN-1\]A$/);
  });

  it.each([
    ["CUSIP number", "922908363"],
    ["Business code number", "541511"],
    ["OMB No.", "1545-0008"],
    ["Attachment Sequence No.", "12A-2024"],
    ["Invoice number", "BCE-2025-0926"],
    ["Number of shares", "1200"],
    ["Account number", "148,500.00"],
    ["Form ID", "Form 1099-INT"],
    ["State", "NC"],
  ])("is left under %s, which names a public number or none", async (label, value) => {
    const page = await shown(under(label, value));
    expect(page).toEqual({ text: `${label} ${value}`, taken: [] });
  });

  it("is covered in every row of its column, and the amounts beside it are not", async () => {
    const page = await shown([
      [40, 100, 7, "Loan number"],
      [160, 100, 7, "Interest"],
      [40, 112, 9, "4471-20-118"],
      [160, 112, 9, "1,204.55"],
      [40, 136, 9, "4471-20-902"],
      [160, 136, 9, "880.10"],
    ]);
    expect(page.taken).toEqual(["ID 4471-20-118", "ID 4471-20-902"]);
    expect(page.text).toBe("Loan number Interest [ID-1] 1,204.55 [ID-2] 880.10");
  });

  it("is covered where a narrow box breaks its label or puts it in the same print", async () => {
    const broken = await shown([
      [40, 100, 6, "Account number (see"],
      [60, 107, 6, "instructions)"],
      [40, 122, 9, "PR-7849-2018-AC"],
    ]);
    expect(broken.taken).toEqual(["ACCT PR-7849-2018-AC"]);
    const same = await shown([
      [40, 100, 9, "Recipient's account number"],
      [40, 110, 9, "PR-7849-2018-AC"],
      [40, 120, 9, "Federal income tax withheld"],
      [40, 130, 9, "4,280.00"],
    ]);
    expect(same.taken).toEqual(["ACCT PR-7849-2018-AC"]);
  });
});

/* Also where no SSN is issued with such digits: the row says what they are. */
it("every number of a row with one label is an SSN", async () => {
  const { taken } = await shown([
    [40, 100, 9, "(3) SSN"],
    [160, 100, 9, "666473826"],
    [260, 100, 9, "400008815"],
    [360, 100, 9, "400008816"],
    [40, 116, 9, "(4) Relationship"],
    [160, 116, 9, "Daughter"],
  ]);
  expect(taken).toEqual(["SSN 666473826", "SSN 400008815", "SSN 400008816"]);
});

describe("a number in cells of its own", () => {
  const cells = (label: string, ...groups: string[]): Print[] => [
    [40, 100, 7, label],
    ...groups.map((group, index): Print => [40 + 45 * index, 112, 9, group]),
  ];
  it.each([
    [["666", "47", "3826"], "SSN", "SSN 666 47 3826"],
    [["666", "|", "47", "|", "3826"], "Your social security number", "SSN 666 | 47 | 3826"],
    [["666", "-", "47", "-", "3826"], "SSN", "SSN 666 - 47 - 3826"],
    [["84", "2917463"], "Employer identification number", "EIN 84 2917463"],
    [["0012", "3456", "7890"], "Account number", "ACCT 0012 3456 7890"],
  ])("is one number: %j", async (groups, label, taken) => {
    expect((await shown(cells(label, ...groups))).taken).toEqual([taken]);
  });

  it("is one number down a narrow cell", async () => {
    expect((await shown(under("SSN", "666", "47", "3826"))).taken).toEqual(["SSN 666 47 3826"]);
    expect((await shown(under("SSN", "666-47-", "3826"))).taken).toEqual(["SSN 666-47-3826"]);
    expect((await shown(under("Account number", "FRT-FILE-", "2024-3829"))).taken).toEqual([
      "ACCT FRT-FILE-2024-3829",
    ]);
  });
});

describe("a number in a line of print", () => {
  it.each([
    ["SSN ending in 3826 on file", "SSN 3826"],
    [
      "SSN \u2022\u2022\u2022-\u2022\u2022-3826 on file",
      "SSN \u2022\u2022\u2022-\u2022\u2022-3826",
    ],
    ["The last four digits of your social security number are 3826.", "SSN 3826"],
    ["remitted under CA ID 800-457-1063 for the year", "ID 800-457-1063"],
    ["in settlement claim HC-CLM-2024-007361 of that year", "ID HC-CLM-2024-007361"],
    ["Tracking no. AB-20417", "ID AB-20417"],
    ["666-00-3826 and SSN 666-47-0000", "SSN 666-00-3826", "SSN 666-47-0000"],
  ])("is covered: %s", async (line, ...taken) => {
    expect((await shown([[40, 100, 9, line]])).taken).toEqual(taken);
  });

  it.each([
    "See section 6050 and Pub. 1220 for details",
    "Call no. 3 of 12 on page 2024",
    "Report the last four quarters of 2024",
    "Enter your SSN on Form 1040 for 2024",
    "Order no. AB-20417 shipped",
    "SSN 000-00-0000 is a blank",
  ])("is left: %s", async (line) => {
    expect(await shown([[40, 100, 9, line]])).toEqual({ text: line, taken: [] });
  });
});

/* A lender's statement in the small print of a form, set in a narrow column between others. */
describe("a number that the end of a line breaks", () => {
  const prose = (...lines: string[]): Print[] =>
    lines.map((line, index) => [40, 100 + 11 * index, 9, line]);
  it.each([
    [["identifies the borrower by SSN 666 47", "3826 and reports"], "SSN 666 47 3826"],
    [["identifies the borrower by SSN 666", "47 3826 and reports"], "SSN 666 47 3826"],
    [["identifies the borrower as 666 47", "3826, who paid"], "SSN 666 47 3826"],
    [["the borrower's SSN 666-47-", "3826, who paid"], "SSN 666-47-3826"],
    [["the borrower's SSN 666-47", "-3826, who paid"], "SSN 666-47-3826"],
    [["the borrower's SSN 66647", "3826, who paid"], "SSN 666473826"],
    [["by the lender, EIN 84-291", "7463, in the year"], "EIN 84-2917463"],
    [["Your account number 0012 3456", "7890 1234 was closed"], "ACCT 0012 3456 7890 1234"],
    [["Your loan number LN-2024-", "208-7194 was closed"], "ID LN-2024-208-7194"],
    [["Your account number 7291-4583-", "6120 was closed"], "ACCT 7291-4583-6120"],
  ])("is whole again: %j", async (lines, taken) => {
    expect((await shown(prose(...lines))).taken).toEqual([taken]);
  });

  it("is whole again beside another column, and back at the left edge", async () => {
    const column = await shown([
      [40, 100, 9, "Some other column of text"],
      [300, 100, 9, "the borrower, SSN 666 47"],
      [40, 111, 9, "goes on with its own words"],
      [300, 111, 9, "3826, who paid the interest"],
    ]);
    expect(column.taken).toEqual(["SSN 666 47 3826"]);
    const edge = await shown([
      [300, 100, 9, "SSN of the borrower: 666 47"],
      [40, 111, 9, "3826, in connection with the loan"],
    ]);
    expect(edge.taken).toEqual(["SSN 666 47 3826"]);
  });

  it("is no number where two lines only end and start with digits", async () => {
    for (const lines of [
      ["You paid interest of 666", "47 weeks after the due date"],
      ["Wages in box 1 were 85000", "4000 of them in tips"],
      ["the total for the year 2024", "12 months of coverage"],
    ]) {
      expect((await shown(prose(...lines))).taken, lines.join(" / ")).toEqual([]);
    }
  });
});
