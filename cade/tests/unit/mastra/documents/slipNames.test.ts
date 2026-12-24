import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { mended } from "../../../../src/mastra/documents/slips";
import { pageOf, type Print, scanOf } from "./pages";

/*
 * Names that OCR misread, in the places that say a name stands there: under a label that asks
 * for one, over a street, and in a row with an SSN or a birth date, all of which may be misread
 * too. One name is in every list of names, the other in none.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-slip-names-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const { allValues, createTokenizer } = await import("../../../../src/mastra/db/idVault");
const { withPageTokens } = await import("../../../../src/mastra/documents/forModel");

async function shown(page: ReturnType<typeof pageOf>) {
  const scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  const [{ text }] = await withPageTokens(await createTokenizer(scope), [page]);
  return { text, values: (await allValues(scope)).map(({ value }) => value) };
}
const labeled = (name: string): Print[] => [
  [40, 100, 6, "RECIPIENT'S name"],
  [40, 112, 9, name],
  [40, 140, 6, "1 Mortgage interest received"],
  [40, 152, 9, "14,820.00"],
];
const beside = (name: string): Print[] => [
  [40, 100, 6, "Dependents"],
  [40, 112, 9, name],
  [260, 112, 9, "666-47-3826"],
  [400, 112, 9, "Daughter"],
];
/* The same places with what says so misread. */
const badlyLabeled = (name: string): Print[] => [
  [40, 100, 6, "RECIPlENTS narne"],
  ...labeled(name).slice(1),
];
const besideBadly = (name: string): Print[] =>
  beside(name).map(([left, line, size, text]) => [
    left,
    line,
    size,
    text.replace("666-47-3826", "66G-47.3826"),
  ]);
const signed = (name: string): Print[] => [
  [40, 100, 6, "Your sgnaase"],
  [40, 112, 9, name],
  [260, 112, 9, "04/14/2025"],
  [400, 112, 9, "Mechanical engineer"],
];
const overStreet = (name: string): Print[] => [
  [40, 100, 9, "2024 Form 1098"],
  [40, 112, 9, name],
  [40, 122, 9, "2847 Quail Hollow Rd"],
  [40, 132, 9, "Boise, ID 8370"],
];

const NAMES = ["Vanessa K. Whitfield", "Okonedo V. Adeyemi"];
it.each([
  ["a small first letter", (name: string) => name[0].toLowerCase() + name.slice(1)],
  [
    "a small last name",
    (name: string) => name.replace(/ (\w)(?=\w+$)/, (all) => all.toLowerCase()),
  ],
  ["a name cut in two", (name: string) => `${name.slice(0, 3)} ${name.slice(3)}`],
  ["a last name cut in two", (name: string) => name.replace(/(\w{4})$/, " $1")],
  ["digits for letters", (name: string) => name.replace("ss", "5s").replace("ko", "k0")],
  ["a piece of the line before it", (name: string) => `|-${name}`],
  ["a comma for the period", (name: string) => name.replace(".", ",")],
  ["a mark before it", (name: string) => `\u2018${name}`],
  ["a mark behind it", (name: string) => `${name}\u201d`],
])("a name with %s is hidden where a name stands", async (_slip, slipped) => {
  for (const name of NAMES) {
    for (const place of [labeled, beside, badlyLabeled, besideBadly, signed, overStreet]) {
      const { text } = await shown(scanOf(place(slipped(name))));
      const [, line] = text.split("\n");
      expect(line.replace(/\[(?:NAME|SSN|ID)-\w+\](?: \(\?\))?/g, "").trim(), line).toMatch(
        /^\u2018?(?: ?[A-Z]\.?)?(?: \u201d)?(?: +Daughter| +04\/14\/2025 +Mechanical engineer)?$/,
      );
    }
  }
});

it("a name that was read right is hidden under every form's label, with a slip in the label", async () => {
  for (const label of [
    "PAYcE'S narne",
    "PAYcR'S/BORROWcR'S narne",
    "TRANSFEROR'S nane",
    "Taxpaycr's name",
    "Taxpaver's narne",
    "PAYER'S/BORROWEP'S name",
    "Nane of proprictor",
    "Partncr's narne, address, city, state, and ZIP code",
    "Box 1. Nane",
  ]) {
    for (const name of ["Vanessa Whitfield", "Okonedo Adeyemi"]) {
      const { text } = await shown(scanOf([[40, 100, 6, label], ...labeled(name).slice(1)]));
      expect(text.split("\n")[1], label).toBe("[NAME-1] [NAME-2]");
    }
  }
});

it("a misread name is hidden behind the edge of its box", async () => {
  const { text } = await shown(
    scanOf([
      [40, 100, 6, "Employee's name"],
      [40, 112, 9, "| R0se Russo"],
    ]),
  );
  expect(text.split("\n")[1]).toMatch(/^\| \[NAME-1\](?: \(\?\))? \[NAME-2\]$/);
});

it("only the word that names a name is mended", () => {
  for (const line of [
    "the game of chance",
    "Paid the same",
    "Mayer's name",
    "Dependents' name",
    "Yes 5 nano",
  ]) {
    expect(mended(scanOf([[40, 100, 9, line]])).layout.text).toBe(line);
  }
});

it('a first name that is also a word is one there in small letters too, and a word like "to" is none', async () => {
  const { text } = await shown(
    scanOf([...beside("violet sandoval"), [40, 180, 9, "Paid to date"]]),
  );
  expect(text).toMatch(/\n\[NAME-1\](?: \(\?\))? \[NAME-2\](?: \(\?\))? +\[SSN-1\]/);
  expect(text).toMatch(/Paid to date$/);
});

it("a first name, an initial and a small last name are a name wherever they stand", async () => {
  const { text } = await shown(
    scanOf([
      [40, 100, 9, "Okonedo V. sandoval-Adeyemi"],
      [40, 120, 9, "Section K. see the instructions"],
    ]),
  );
  expect(text.replace(/ \(\?\)/g, "")).toMatch(/^\[NAME-1\] V. \[NAME-2\]\s+Section K. see the/);
});

it("a name of two letters beside an SSN is hidden when it was read well", async () => {
  for (const [name, expected] of [
    ["Vu", "[NAME-1]"],
    ["Ty Au", "[NAME-1] [NAME-2]"],
    ["CO", "CO"],
    ["Eo?", "Eo (?)"],
  ]) {
    const { text } = await shown(scanOf(beside(name)));
    expect(text.split("\n")[1]).toMatch(
      new RegExp(`^${expected.replace(/[[\]()?]/g, "\\$&")} {2}`),
    );
  }
});

it('a name in one cell with its date, or behind the first borrower\'s "and", is hidden', async () => {
  const { text, values } = await shown(
    scanOf([
      [40, 100, 9, "Vanessa Whitfield 06/21/2024"],
      [40, 130, 9, "and Adeyemi lturbide"],
      [40, 140, 9, "2847 Quail Hollow Rd"],
      [40, 180, 6, "Name"],
      [240, 180, 6, "Birth date"],
      [40, 192, 9, "0konedo Adeyemi"],
      [240, 192, 9, "05/30/2020"],
    ]),
  );
  expect(text).not.toMatch(/Vanessa|Whitfield|lturbide|konedo|Adeyemi/);
  expect(text).toMatch(/^and \[NAME/m);
  expect(values).toContain("Iturbide");
});

it("what stands before a date alone is a person only by its label or its name", async () => {
  const lines = [
    "Toyota Tacoma",
    "Kitchen remodel",
    "Vanguard Wellington Admiral",
    "Lisinopril",
    "Paid interest and lnsurance",
  ];
  for (const line of lines) {
    const date: Print = [240, 100, 9, "03/14/2024"];
    const { text } = await shown(scanOf([[40, 100, 9, line], date]));
    expect(text).not.toContain("[");
  }
});

it("a security that was sold and an office over its address are no one's name", async () => {
  const sale: Print[] = [
    [40, 100, 9, "AAPL (LT)"],
    [120, 100, 9, "912-47-2018"],
    [220, 100, 9, "06/14/2019"],
    [320, 100, 9, "03/22/2024"],
    [420, 100, 9, "18,420.00"],
  ];
  const paid: Print[] = [
    [40, 120, 9, "Dividend Reinvestment"],
    [220, 120, 9, "06/15/2024"],
    [420, 120, 9, "562.18"],
  ];
  const office: Print[] = [
    [40, 150, 9, "Vellmark Dental"],
    [40, 160, 9, "2847 Quail Hollow Rd"],
  ];
  const { text } = await shown(scanOf([...sale, ...paid, ...office]));
  expect(text).not.toContain("NAME");
});

it("a capital or a period that is sure to be one is put back", async () => {
  const { values } = await shown(scanOf(beside("okonedo V, Adeyemi")));
  expect(values).toEqual(expect.arrayContaining(["Okonedo", "Adeyemi"]));
});

it("a label before a name beside an SSN is none of it", async () => {
  for (const label of ["Daughter:", "Client:", "Payee:"])
    for (const [cell, shows] of [
      [`${label} Okonedo Adeyemi`, `${label} [NAME-1] [NAME-2]`],
      [label, label],
      ["Okonedo Adeyemi:", "[NAME-1] [NAME-2]:"],
    ]) {
      const { text } = await shown(
        scanOf([
          [40, 112, 9, cell],
          [400, 112, 9, "666-47-3826"],
        ]),
      );
      expect(text.replace(/ +(?=\[SSN)/, " "), cell).toBe(`${shows} [SSN-1]`);
    }
});

it("a word of the form, a business and an address beside an SSN stay to their own rules", async () => {
  const cells = [
    "Employee's social security number",
    "Daughter",
    "14,820.00",
    "Wages, tlps, other",
  ];
  for (const cell of cells) {
    const { text } = await shown(
      scanOf([
        [40, 112, 9, cell],
        [400, 112, 9, "666-47-3826"],
      ]),
    );
    expect(text).toMatch(new RegExp(`^${cell} +\\[SSN-1\\]$`));
  }
});

it("a text that no OCR read keeps its own capitals", async () => {
  const { text } = await shown(pageOf(beside("-okonedo adeyemi")));
  expect(text).toContain("-okonedo adeyemi");
});

it("the last name on a driver's license is hidden, whatever its small number was read as", async () => {
  for (const [last, given] of [
    ["WHITFIELD", "VANESSA KATE"],
    ["ADEYEMI", "OKONEDO"],
  ]) {
    const { text } = await shown(
      scanOf([
        [40, 40, 12, "TEXAS DRIVER LICENSE"],
        [40, 60, 6, "4d DL"],
        [80, 60, 9, "38271946"],
        [40, 74, 6, "3 DOB"],
        [80, 74, 9, "08/23/1987"],
        [40, 88, 6, "[J]"],
        [80, 88, 9, last],
        [80, 102, 9, given],
        [40, 130, 6, "9 Class"],
        [80, 130, 9, "C"],
      ]),
    );
    const plain = text.replace(/\[NAME-\w+\]/g, "[NAME]").replace(/ {2,}/g, "  ");
    expect(plain).toMatch(
      /4d DL {2}\[ID-1\]\n3 DOB {2}\[DOB-1987-1\]\n\[J\] {2}\[NAME\]\n +\[NAME\]/,
    );
    expect(plain).toMatch(/9 Class {2}C$/);
  }
});
