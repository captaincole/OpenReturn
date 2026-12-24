import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { KINDS } from "../../../../src/mastra/redact/kinds";
import { pageOf, type Print } from "./pages";

/*
 * Phone numbers, addresses and birth dates as OCR misreads them. Beside its
 * label none may stay readable, and one that was read wrong is marked "(?)",
 * so that Cade asks before he records it.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-slip-contacts-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const { allValues, createTokenizer } = await import("../../../../src/mastra/db/idVault");
const { withPageTokens } = await import("../../../../src/mastra/documents/forModel");
const { contactsMended } = await import("../../../../src/mastra/documents/slipContacts");

/* A page that OCR read, as the model gets it, and the values behind its tokens. */
async function scanned(...lines: Print[]) {
  const scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  const page = pageOf(lines);
  const words = page.words.map((word) => ({ ...word, ocr: true as const }));
  const [{ text }] = await withPageTokens(await createTokenizer(scope), [{ ...page, words }]);
  return { text, values: (await allValues(scope)).map(({ value }) => value) };
}
const oneLine = (text: string) => text.trim().replace(/\s+/g, " ");

describe("a value that can be read in one way only is mended, and marked", () => {
  it.each<[string, string, string]>([
    ["DOB: O4/l2/1982", "DOB: [DOB-1982-1] (?)", "04/12/1982"],
    ["Date of birth 04-12-198Z", "Date of birth [DOB-1982-1] (?)", "04-12-1982"],
    ["D0B 04/12/1982", "DOB [DOB-1982-1]", "04/12/1982"],
    ["Phone: (720} 555-O101", "Phone: [PHONE-1] (?)", "(720) 555-0101"],
    ["Phone: {720)555-0l01", "Phone: [PHONE-1] (?)", "(720)555-0101"],
    ["Tel. 7Z0-555-0101.", "Tel. [PHONE-1] (?).", "720-555-0101"],
    /* Not a birth date, and read better too. */
    ["Coverage start O1/01/2025", "Coverage start 01/01/2025 (?)", ""],
  ])("%j", async (printed, shown, value) => {
    const { text, values } = await scanned([40, 100, 9, printed]);
    expect(oneLine(text)).toBe(shown);
    expect(values).toEqual(value ? [value] : []);
  });
});

describe("a value that can't be mended is hidden as it was read, and its field refuses it", () => {
  it.each<[string, string]>([
    ["DOB: 0/12/1982", "DOB: [DOB-1] (?)"],
    ["DOB: 04/12/198", "DOB: [DOB-1] (?)"],
    ["DOB: 0412/1982", "DOB: [DOB-1] (?)"],
    ["Date of birth: April l2, 19 82", "Date of birth: [DOB-1] (?)"],
    ["Phone no. 720-555-010", "Phone no. [PHONE-1] (?)"],
    ["Fax 720 5S5 01O1", "Fax [PHONE-1] (?)"],
    ["Email: dana.reyesexample.com", "Email: [EMAIL-1] (?)"],
    ["E-mail address: dana\u00A9example.com", "E-mail address: [EMAIL-1] (?)"],
  ])("%j", async (printed, shown) => {
    const { text, values } = await scanned([40, 100, 9, printed]);
    expect(oneLine(text)).toBe(shown);
    const kind = shown.match(/\[([A-Z]+)/)![1] as "DOB" | "PHONE" | "EMAIL";
    expect(() => KINDS[kind].inField!(values[0], [])).toThrow(/Ask the taxpayer|ask the taxpayer/);
  });

  it("an address that was parted, with no label near", async () => {
    const { text } = await scanned(
      [40, 100, 9, "12 Elm St, Boise, ID 83702"],
      [320, 100, 9, "dreyes ton@nwp .example.com"],
      [320, 110, 9, "okonedo76@tastpost. example"],
      [40, 120, 9, "BUY 50 Common @ 38.40"],
    );
    const [first, parted, second] = text.split(/\n+/).map(oneLine);
    expect(first).toBe("[ADDR-1], [CITY-1], ID [ZIP-1] [EMAIL-1] (?)");
    expect(parted).toBe("[EMAIL-2] (?)");
    expect(second).toBe("BUY 50 Common @ 38.40");
  });
});

it("an address is always marked: a wrong letter in it looks like a right one", async () => {
  const { text } = await scanned([40, 100, 9, "Contact: Ibjork@examp1e.com"]);
  expect(oneLine(text)).toBe("Contact: [EMAIL-1] (?)");
});

it("a phone number behind its area code is hidden whatever became of its dash", async () => {
  for (const value of ["(704) 555=0593", "(704) 5550593", "(704) 55-03099", "(704) 555-0593%"]) {
    const { text } = await scanned([40, 100, 9, `Call ${value} today`]);
    expect(text, value).toMatch(/^Call \[PHONE-1\](?: \(\?\))?%? today$/);
  }
  const { text } = await scanned([40, 100, 9, "Loss (500) 123456 and (500) 1234.56"]);
  expect(text).toBe("Loss (500) 123456 and (500) 1234.56");
});

it("what was read well is left as it is, and so is a page with a text of its own", async () => {
  const lines: Print[] = [
    [40, 100, 9, "Phone: (720) 555-0101, fax +44 20 7946 0958"],
    [40, 120, 9, "DOB: 04/12/1982"],
    [40, 140, 9, "Call the IRS at 1-800-829-1040. P.O. Box 12, POB 1982"],
  ];
  const { text } = await scanned(...lines);
  expect(text.split(/\n+/).map(oneLine)).toEqual([
    "Phone: [PHONE-1], fax [PHONE-2]",
    "DOB: [DOB-1982-1]",
    "Call the IRS at 1-800-829-1040. [ADDR-1], [ADDR-2]",
  ]);
  const page = pageOf([[40, 100, 9, "Lot O1/01/2025, part 7Z0-555-0101, D08 1/2"]]);
  expect(contactsMended(page)).toEqual(page);
});

/* One slip at every place of a value: a look-alike, a character lost, doubled, or parted from the next. */
const LOOKS: Record<string, string> = {
  "0": "O",
  "1": "l",
  "2": "Z",
  "5": "S",
  "6": "G",
  "8": "B",
  "(": "{",
  ")": "}",
  l: "1",
  o: "0",
  s: "5",
};
const slipsOf = (value: string) =>
  [...value].flatMap((char, at) => {
    const put = (text: string) => value.slice(0, at) + text + value.slice(at + 1);
    return [put(LOOKS[char] ?? char), put(""), put(char + char), at > 0 ? put(` ${char}`) : value];
  });

/* The label to the left of the value, over it, and at the head of its column. */
const PLACES: Array<[string, (label: string, value: string) => Print[]]> = [
  ["after its label", (label, value) => [[40, 100, 9, `${label}: ${value}`]]],
  [
    "in the box under it",
    (label, value) => [
      [40, 100, 6, "1 Wages"],
      [220, 100, 6, label],
      [40, 112, 9, "85,000.00"],
      [220, 112, 9, value],
    ],
  ],
];
const VALUES: Array<["PHONE" | "EMAIL" | "DOB", string[], string[]]> = [
  ["PHONE", ["Phone no.", "Daytime telephone number"], ["(720) 555-0158", "720-555-0158"]],
  ["EMAIL", ["Email address", "E-mail"], ["dana.reyes@example.com"]],
  ["DOB", ["Date of birth", "Recipient's DOB"], ["06/12/1985", "06-12-1985"]],
];
const cases = VALUES.flatMap(([kind, labels, values]) =>
  PLACES.flatMap(([place, print]) =>
    labels.flatMap((label) => values.map((value) => ({ kind, place, label, value, print }))),
  ),
);

describe("one slip anywhere leaves nothing to read", () => {
  it.each(cases)("$kind $value $place, $label", async ({ kind, label, value, print }) => {
    const keyOf = (text: string) => KINDS[kind].keys(text, true).join();
    const readable: string[] = [];
    for (const slip of new Set(slipsOf(value))) {
      const { text, values } = await scanned(...print(label, slip));
      const rest = oneLine(text).replace(label, "").replace("85,000.00", "").replace("1 Wages", "");
      const left = rest.replace(/\[[A-Z]+-(?:\d{4}-)?\d+[a-z]*\]( \(\?\))?/g, "");
      /* A letter lost in an address is one that only the reader can doubt. */
      const wrong = kind !== "EMAIL" && values.some((each) => keyOf(each) !== keyOf(value));
      if (/[\p{L}\d]/u.test(left)) readable.push(`${slip} → ${rest}`);
      /* "006/12/1985" is taken for an SSN, which the field of a birth date refuses too. */
      else if (wrong && rest.includes(`[${kind}`) && !rest.includes("(?)"))
        readable.push(`${slip} → unmarked ${rest} ${values}`);
    }
    expect(readable).toEqual([]);
  });
});
