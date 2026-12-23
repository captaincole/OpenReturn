import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { pageOf, type Print, scanOf } from "./pages";

/*
 * Names that OCR misread, in the two places that say a name stands there: under a label that
 * asks for one, and in a row with an SSN. One is in every list of names, the other in none.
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
])("a name with %s is hidden where a name stands", async (_slip, slipped) => {
  for (const name of NAMES) {
    for (const lines of [labeled(slipped(name)), beside(slipped(name))]) {
      const { text } = await shown(scanOf(lines));
      const [, line] = text.split("\n");
      expect(line.replace(/\[(?:NAME|SSN)-\w+\](?: \(\?\))?/g, "").trim(), line).toMatch(
        /^[A-Z]?\.?(?: +Daughter)?$/,
      );
    }
  }
});

it("a capital or a period that is sure to be one is put back", async () => {
  const { values } = await shown(scanOf(beside("okonedo V, Adeyemi")));
  expect(values).toEqual(expect.arrayContaining(["Okonedo", "Adeyemi"]));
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
