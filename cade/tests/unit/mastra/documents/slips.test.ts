import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { layOut } from "../../../../src/mastra/documents/layout";
import { mended } from "../../../../src/mastra/documents/slips";
import { pageOf, type Print, scanOf } from "./pages";

/*
 * Numbers that OCR misread. What a model sees of a scan is a token marked unsure:
 * for the number mended where it can be one number only, else for what was read. The
 * examples are slips that OCR made on synthetic forms, with their digits changed.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-slips-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const { allValues, createTokenizer } = await import("../../../../src/mastra/db/idVault");
const { withPageTokens } = await import("../../../../src/mastra/documents/forModel");
const { resolveDeep } = await import("../../../../src/mastra/redact/idResolve");

const newScope = async () => {
  const scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  return scope;
};
async function shown(...pages: ReturnType<typeof pageOf>[]) {
  const scope = await newScope();
  const texts = await withPageTokens(await createTokenizer(scope), pages);
  const values = (await allValues(scope)).map(({ token, value }) => `${token} ${value}`);
  return { text: texts.map(({ text }) => text).join("\n"), values, scope };
}

/* A value in the box of its label, with an amount beside it. */
const boxed = (label: string, value: string): Print[] => [
  [40, 100, 6, label],
  [240, 100, 6, "1 Wages, tips, other"],
  [40, 112, 9, value],
  [240, 112, 9, "148,500.00"],
];
const SSN = "Employee's social security number";

/* Every pass goes over every one of these. "{}" is where the amount stands, "||" where a cell ends, "?" an unsure word. */
describe("an amount", () => {
  const AMOUNTS =
    "12,500 $12,500 $500 $30039 75,001 99,508 1,250 (1,250.00) $1,234.56 45.00 1,250,000 -$2,500";
  const PLACES = [
    "St. Jude {}",
    "Depreciation, SL {}",
    "we paid Maria, then {} to",
    "Loan, bal. {}",
    "Anchorage, AK {}",
    "Okonedo Adeyemi, TX {}",
    "Austin TX {} 78745",
    "P.O. Box {}",
    "SSN {}",
    "SSN 666-47-3826 {}",
    "Account number {}",
    "Account number 55009173 {}",
    "Phone (720) {}",
    "Phone 720-555-010 {}",
    "Date of birth {}",
    "Employer's name {}",
    "Temilade Okonedo {}",
    "Temilade Okonedo||{}||01/15/2023",
    "Temilade Okonedo||666-47-3826||{}",
    "Shares? {}? 7850?",
    "Box? 12500? of {}?",
    "{} Main Street",
    "{} Quail Hollow Rd",
    "{} dana@example. com",
    "{}",
  ];
  const cells = (text: string, row: number) =>
    text.split("||").map((cell, at): Print => [40 + 180 * at, 100 + 12 * row, 9, cell]);

  it.each(PLACES)("is never touched: %s", (place) => {
    for (const amount of AMOUNTS.split(" ")) {
      const line = place.replace("{}", amount);
      for (const label of ["Recipient's name", "SSN", "Account number", "Address", "Statement"]) {
        const rows = [...cells(label, 0), ...cells(line, 1), ...cells("Reno, NV 89520", 2)];
        const { layout, hidden } = mended(scanOf(rows));
        const words = layout.lines.flat().flatMap((phrase) => phrase.words);
        const own = words.find(({ text }) => text === amount);
        expect(own && layout.text.slice(own.start, own.end), `${label}: ${line}`).toBe(amount);
        const over = hidden.filter(({ start, end }) => start < own!.end && end > own!.start);
        expect(over, `${label}: ${line}`).toEqual([]);
      }
    }
  });
});

describe("a number that OCR misread", () => {
  /* The loose pass of an earlier redaction tool, case by case: up to three letters for digits. */
  it.each([
    ["one letter", "Social Security Number: G66-45-6789", "666-45-6789"],
    ["two letters", "SSN: GG6-45-6789", "666-45-6789"],
    ["three letters", "SSN: GG6-4S-6789", "666-45-6789"],
    ["a longer label", "taxpayer identification G66-45-6789", "666-45-6789"],
    ["a comma in it", "SSN: 666 45 6,789", "666-45-6789"],
    ["a comma and spaces in it", "SSN: 666 - 45 - 6,789", "666-45-6789"],
    ["no dashes", "SSN: 666A5678l", undefined],
    ["a letter that is a 7", "SSN: 666-45-6T89", undefined],
    ["a letter that is a 6 or a 9", "SSN: 666-45-678g", undefined],
    ["an ITIN", "Tax ID: g78-70-1234", undefined],
    ["four letters", "SSN: GG6-4S-G789", undefined],
    ["a digit twice", "Your social security number: 666-455-6789", undefined],
    ["a comma for a space", "Your social security number: 666,45", undefined],
  ])("is mended or hidden after its label: %s", async (_slip, line, number) => {
    const { text, values } = await shown(scanOf([[40, 100, 9, line]]));
    expect(text.trim()).toMatch(/^[^\d[]+ \[(?:SSN|TIN)-1\] \(\?\)$/);
    expect(values).toEqual([expect.stringMatching(/^\[\w+-1\] /)]);
    expect(values[0].slice(values[0].indexOf(" ") + 1)).toBe(number ?? line.split(" ").at(-1));
  });

  it.each([
    ["letters for digits", "6G6-47-3B26", "666-47-3826"],
    ["lines between cells", "666|47|3826", "666-47-3826"],
    ["the same as ones", "66614713826", "666-47-3826"],
    ["a period for a dash", "666-47.3826", "666-47-3826"],
    ["a speck in it", "666-47-38'26", "666-47-3826"],
    ["a digit lost", "666-47-382", undefined],
    ["a digit twice", "666-477-3826", undefined],
    ["a group lost", "666 -3826", undefined],
    ["a group that is no number", "666 hi -3826", undefined],
    ["a letter for two digits", "666 b3 3826", undefined],
    ["pieces", "1 67 3826", undefined],
  ])("in the box of an SSN is mended or hidden: %s", async (_slip, value, number) => {
    const { text, values } = await shown(scanOf(boxed(SSN, value)));
    expect(text).toMatch(/\n\[SSN-1\] \(\?\) +148,500\.00$/);
    expect(values).toEqual([`[SSN-1] ${number ?? value}`]);
  });

  it.each([
    ["*kk_kk_3826", "***-**-3826"],
    ["***-**.3826", "***-**-3826"],
    ["\u2022\u2022\u2022-\u2022\u2022.3826", "***-**-3826"],
    ["\u2022\u25CF_-\u2022_ 3B26", "***-**-3826"],
    ["*hk_*%_3B26", "***-**-3826"],
    ["*kk_kk_382)Q", "*kk_kk_382)Q"],
    ["**k _**_3Q2q6", "**k _**_3Q2q6"],
    ["x%.3826", "x%.3826"],
    ["wk. 3826", "wk. 3826"],
    ["Kk Kk _**k_Gq826", "Kk Kk _**k_Gq826"],
    ["rik x.3826", "*****3826"],
    ["seen-3826", "*****3826"],
    /* Two stars came out as digits. */
    ["wrx 44.3826", "wrx 44.3826"],
    ["3826", "3826"],
  ])("hides what is left of a masked number: %s", async (value, number) => {
    const { text, values } = await shown(scanOf(boxed("RECIPIENT'S TIN", value)));
    expect(text).toMatch(/\n\[SSN-1\] \(\?\) +148,500\.00$/);
    expect(values).toEqual([`[SSN-1] ${number}`]);
  });

  it("knows whose a masked number is once it is mended, and files neither that nor half a number", async () => {
    const page = scanOf([
      [40, 100, 9, "SSN: 666-47-3826"],
      [40, 130, 9, "SSN: *hk_*%_3B26 Partnership"],
      [40, 160, 9, "SSN: 666-12-345"],
    ]);
    const { text, scope } = await shown(page);
    expect(text).toMatch(
      /^SSN: \[SSN-1\]\n\nSSN: \[SSN-1b\] \(\?\) Partnership\n\nSSN: \[SSN-2\] \(\?\)$/,
    );
    const filed = (token: string) => resolveDeep(scope, { employee: { ssn: token } });
    await expect(filed("[SSN-1]")).resolves.toMatchObject({
      value: { employee: { ssn: "666-47-3826" } },
    });
    await expect(filed("[SSN-1b]")).rejects.toThrow("last four digits");
    await expect(filed("[SSN-2]")).rejects.toThrow("does not have the form of an SSN");
  });

  it.each([
    ["social security number", "Esployee's sacial secunty mumber"],
    ["employer identification number", "b Employer identlficatlon nurnber (E1N)"],
    ["TIN", "RECIPIENT'S TlN"],
  ])("finds its label spelled wrong as well: %s", async (_label, printed) => {
    const { text } = await shown(scanOf(boxed(printed, "66-647-382")));
    expect(text).toMatch(/\n\[\w+-1\] \(\?\) +148,500\.00$/);
  });

  it("is read behind the edge of its box", async () => {
    const { text } = await shown(
      scanOf(boxed("Account number (see instructions)", "| 0070.4419 2286")),
    );
    expect(text).toContain("| [ACCT-1]");
  });

  it("is asked about where a letter in a code may be a digit", async () => {
    for (const [code, expected] of [
      ["TBCOO88431297", "[ACCT-1] (?)"],
      ["TBC4488431297", "[ACCT-1]"],
    ]) {
      const { text } = await shown(scanOf([[40, 100, 9, `Account number: ${code}`]]));
      expect(text).toBe(`Account number: ${expected}`);
    }
  });

  it("is whole again after the end of a line, with a letter in either part", async () => {
    for (const [first, second] of [
      ["666 47", "3B26,"],
      ["6G6", "47 3826,"],
      ["666-47-", "3B26,"],
    ]) {
      const { text, values } = await shown(
        scanOf([
          [40, 100, 9, `identifies the borrower by SSN ${first}`],
          [40, 111, 9, `${second} who paid the interest`],
        ]),
      );
      expect(text.replace(/\s+/g, " ")).toBe(
        "identifies the borrower by SSN [SSN-1] (?), who paid the interest",
      );
      expect(values).toEqual(["[SSN-1] 666-47-3826"]);
    }
  });

  it("hides an account whose label or dashes were lost, by its letters and digits", async () => {
    const page = scanOf([
      [40, 100, 9, "Accom number 'sop'"],
      [40, 112, 9, "LMCC-STU 0482731"],
      [40, 140, 9, "The claim number on file is UI-2024-WI |-5589427."],
      [40, 170, 9, "Account number (see"],
      [90, 180, 9, "instructions)"],
      [40, 194, 9, "PR-7849-2018-AC"],
    ]);
    const { text } = await shown(page);
    expect(text.match(/\d+/g)?.filter((digits) => digits.length > 1)).toEqual([]);
  });

  it("hides a number with the form of an SSN where no label is left", async () => {
    const line = (value: string) => scanOf([[40, 100, 9, `Dana Voss ${value} Boulder`]]);
    for (const value of ["666-47-382", "6G6-47-3826", "666.47.3826", "666 47 38Z6"]) {
      const { text } = await shown(line(value));
      expect(text, value).toBe("[NAME-1] [NAME-2] [SSN-1] (?) Boulder");
    }
  });

  it("hides most of a number in no form at all, with no label near", async () => {
    for (const value of [
      "s66-473826",
      "H1-882607%",
      "SGl-5520075%",
      "4\u00AB8826073",
      "41.8826073",
      "66?-4-3826",
      "4/1-69-1027",
      "84-2917-463",
      "PR.7849-2018-AC",
      "Z666-4738",
      "PO1847293",
      "WX-STU-TOe19384",
      /* With a speck in it, taken for a point or a comma. */
      "666-47-5,279",
      "66.6-4.7-5,279",
      "885.7-053208",
      /* The first groups are guesses, and the last four digits are right. */
      "Toas-11-8837",
      "S4q-II-8837",
      "6a9-1l-8837",
    ]) {
      const { text } = await shown(scanOf([[40, 100, 9, `See ${value} here`]]));
      expect(text.replace(/\[\w+-1\]/, ""), value).toMatch(/^See (?:PR\.)?(?: \(\?\))?%? here$/);
    }
  });

  it("hides a number that came out in pieces, of which OCR was not sure", async () => {
    const pieces = ["4120? y? 479100?", "a 327? Employee? 5.0468?", "412? 8.3? 5067?"];
    for (const label of ["a Employee's SSA number", "a Ernpl0yee S9A nunber", "Year"]) {
      for (const value of pieces) {
        const { text } = await shown(scanOf(boxed(label, value)));
        expect(text.split("\n")[1], value).toMatch(/^(?:a )?\[\w+-1\] \(\?\) +148,500.00$/);
      }
    }
    for (const value of [
      "1099? NEC 2024?",
      "2024? 1040? 1545-0074?",
      "12,500? 4,870?",
      "Shares? 12500? 7850?",
      "Box? 12500? of 18000?",
    ]) {
      const { text } = await shown(scanOf(boxed("Form", value)));
      expect(text).not.toMatch(/\[/);
    }
  });

  it("is a birth date under its label, with its slashes lost or read as ones", async () => {
    for (const day of ["122712018", "[122712018", "12/2712018", "12127/2018"]) {
      const { text } = await shown(
        scanOf([
          [40, 100, 6, "SSN"],
          [240, 100, 6, "Birth date"],
          [40, 112, 9, "666-47-3826"],
          [240, 112, 9, day],
        ]),
      );
      expect(text.split("\n")[1], day).toMatch(/^\[SSN-1\] +\[?\[DOB-1\] \(\?\)$/);
    }
  });

  it("knows a label by all of its letters, cut in two or with a slip in a short word", async () => {
    const { text, values } = await shown(
      scanOf([
        [40, 100, 6, "RE CIPIENT STIN"],
        [40, 112, 9, "66G-473826"],
        [40, 140, 9, "Check #666473826"],
        [40, 170, 6, "Dale of birth"],
        [40, 182, 9, "04/12/1982"],
      ]),
    );
    expect(values).toEqual(["[TIN-1] 666473826", "[DOB-1982-1] 04/12/1982"]);
    expect(text).toMatch(/^RECIPIENT'S TIN\n/);
    expect(text).toContain("Check #[TIN-1]");
  });

  it("takes no other words for a label", () => {
    const lines: Print[] = [
      [40, 100, 6, "Seller's TIN"],
      [240, 100, 6, "PAYEE'S TIN"],
      [40, 110, 6, "List name of payer"],
      [240, 110, 6, "Employer Name"],
      [40, 120, 6, "Plan number"],
      [40, 140, 6, "(a) Name"],
      [90, 140, 6, "identification"],
      [40, 160, 6, "telephone"],
      [96, 160, 6, "1a"],
      [120, 160, 6, "number"],
    ];
    expect(mended(scanOf(lines)).layout.text).toBe(layOut(pageOf(lines)).text);
  });

  it("asks about a code with a letter among its digits, and hides what is joined to one", async () => {
    const shownOf = async (value: string) =>
      (await shown(scanOf([[40, 100, 9, `Account number: ${value}`]]))).text;
    expect(await shownOf("CRC-NPL-2018-77364")).toBe("Account number: [ACCT-1]");
    expect(await shownOf("CRC-NPL-2U18-77364")).toBe("Account number: [ACCT-1] (?)");
    expect(await shownOf("7849-201g-AC")).toBe("Account number: [ACCT-1] (?)");
    expect(await shownOf("PR-7849-201 g-AC")).toBe("Account number: [ACCT-1] (?)");
  });
});

describe("what OCR read that is no such number", () => {
  it.each([
    "148,500.00",
    "\u201C$187,450.00\u2019",
    "$1,234",
    "1,234.S6",
    "35847200",
    "12/31/2024",
    "DEC-21-2024",
    "Form 1099-INT",
    "OMB No. 1545-0008",
    "Rev. 10-2024",
    "(303) 555-0119",
    "303-555-0119",
    "12500 Main St",
    "Oakland, CA 94601-1234",
    "2024",
    "922908363",
    "DEC-15-2024 14:30",
    "(Rev. 1.2/3.1/2024)",
    "2024-01-31",
    "section 1.6050S-1",
    "Form 1099-SA 1099-SA",
    "1545-0008 2024",
    "1-800-829-1040",
    "$100,001\u2013$150,000",
    "1250 -3375",
    "$1,000-2,500",
    "section 1.263A-4",
    "15.45-2129",
    "1040-NR, or 1041",
    "1040/1040-SR",
    "12.3456",
  ])("stays as it was, with and without a label near: %s", (value) => {
    const lines: Print[] = [
      [40, 100, 9, `See ${value} here`],
      [40, 140, 6, "CUSIP"],
      [40, 152, 9, "922908363"],
      [240, 140, 6, "2 Federal income tax withheld"],
      [240, 152, 9, value],
    ];
    const { layout, hidden } = mended(scanOf(lines));
    expect(layout.text).toBe(layOut(pageOf(lines)).text);
    expect(hidden).toEqual([]);
  });

  it("stays as it is after the word that says it is a CUSIP", async () => {
    const { text } = await shown(scanOf([[40, 100, 9, "CUSIP number 912828ZZ1"]]));
    expect(text).toContain("912828ZZ1");
  });

  it("stays in the box beside an SSN's label too, if the form says what it is", () => {
    for (const value of [
      "OMB No. 1545-0008",
      "Cat. No. 11320B",
      "Form 1040-SR",
      "2024",
      "2024 tax year",
      "Rev. 1-2024",
    ]) {
      const page = scanOf([
        [40, 100, 6, "a Employee's social security number"],
        [240, 100, 6, value],
      ]);
      expect(mended(page).hidden, value).toEqual([]);
    }
  });

  it("is an amount, marked where its look says that it may be wrong", async () => {
    const amounts = async (value: string) =>
      (
        await shown(
          scanOf([
            [40, 100, 9, "Total"],
            [240, 100, 9, value],
          ]),
        )
      ).text.replace(/ +/g, " ");
    expect(await amounts("$487,294 18")).toBe("Total $487,294.18 (?)");
    expect(await amounts("376 04")).toBe("Total 376 04");
    expect(await amounts("7.000")).toBe("Total 7.000 (?)");
    expect(await amounts("7.000 $1,234.56")).toBe("Total 7.000 $1,234.56");
    expect(await amounts("$7.000 1,234.56")).toBe("Total $7.000 (?) 1,234.56");
    expect(await amounts("1O1,137.01")).toBe("Total 1O1,137.01 (?)");
    expect(await amounts("7.125%")).toBe("Total 7.125%");
    expect(await amounts("7.50")).toBe("Total 7.50");
    expect(await amounts("$1,234.56")).toBe("Total $1,234.56");
    expect(await amounts("250000000")).toBe("Total 250000000");
  });

  it("is asked about where it alone in its column has a dollar sign, which may have been a 5", async () => {
    const column = async (...values: string[]) => {
      const rows = values.map((value, row): Print => [
        140 - value.length * 4.5,
        100 + 14 * row,
        9,
        value,
      ]);
      const { text } = await shown(scanOf([[300, 40, 9, "Single: $15,750"], ...rows]));
      return text
        .split("\n")
        .slice(-values.length)
        .map((line) => line.trim());
    };
    const plain = ["1,204", "18,493", "2,071", "9,257"];
    expect(await column("$1,017", ...plain)).toEqual(["$1,017 (?)", ...plain]);
    const signed = ["$1,017", ...plain, "$22,025"];
    expect(await column(...signed)).toEqual(signed);
  });

  it("is an amount under or after the words that also stand for a tax", async () => {
    const lines: Print[] = [
      [40, 100, 6, "3 Social security wages"],
      [40, 112, 9, "148500"],
      [240, 100, 6, "Social security"],
      [240, 112, 9, "14850"],
      [40, 140, 9, "Social Security 85123 of all, direct deposit 12500"],
    ];
    const { text } = await shown(scanOf(lines));
    expect(text.match(/\d{3,}/g)).toEqual(["148500", "14850", "85123", "12500"]);
  });

  it("is no matter for a page with a text layer, whose letters are letters", async () => {
    for (const value of ["6G6-47-3B26", "666-47-382", "x%.3826", "66614713826"]) {
      const page = pageOf(boxed(SSN, value));
      expect(mended(page)).toEqual({ layout: expect.anything(), hidden: [] });
      const { text } = await shown(page);
      expect(text, value).not.toContain("(?)");
    }
  });

  it("is no matter for the text layer around a picture, and the picture's own words are mended", async () => {
    const [typed, seen] = [
      pageOf([[40, 100, 9, "SSN: 666-47-382"]]),
      scanOf([[40, 200, 9, "SSN: 6G6-47-3826"]]),
    ];
    const { values } = await shown({ ...typed, words: [...typed.words, ...seen.words] });
    expect(values).toEqual(["[SSN-1] 666-47-3826"]);
  });

  it("leaves a number that was read well without a mark", async () => {
    const { text } = await shown(scanOf(boxed(SSN, "666-47-3826")));
    expect(text).toMatch(/\n\[SSN-1\] +148,500\.00$/);
  });
});

describe("a mended page", () => {
  it("keeps every word in its place", () => {
    const { layout } = mended(scanOf(boxed(SSN, "66614713826")));
    expect(layout.text).toMatch(/\n666-47-3826 +148,500\.00$/);
    for (const word of layout.lines.flat().flatMap((phrase) => phrase.words)) {
      expect(layout.text.slice(word.start, word.end).trim()).toBe(word.text);
    }
  });
});

describe("the passes over a misread page", () => {
  /* One after the other they could take what the last one mended or found for something else. */
  it("leave a phone number, a ZIP code and a date to their own rules", async () => {
    const { text, values } = await shown(
      scanOf([
        [40, 100, 6, "Telephone number"],
        [240, 100, 6, SSN],
        [40, 112, 9, "720-555-010"],
        [240, 112, 9, "6G6-47-3826"],
        [40, 140, 9, "2847 Stuart 5treet"],
        [40, 152, 9, "Denver, C0 80212-3826"],
        [40, 176, 6, "D0B"],
        [40, 188, 9, "O4/l2/1982"],
      ]),
    );
    expect([...values].sort()).toEqual([
      "[ADDR-1] 2847 Stuart Street",
      "[CITY-1] Denver",
      "[DOB-1982-1] 04/12/1982",
      "[PHONE-1] 720-555-010",
      "[SSN-1] 666-47-3826",
      "[ZIP-1] 80212-3826",
    ]);
    expect(text).toMatch(/\[PHONE-1\] \(\?\) +\[SSN-1\] \(\?\)/);
    expect(text).toContain("[CITY-1], CO (?) [ZIP-1]");
    expect(text).toContain("[DOB-1982-1] (?)");
  });

  it("take what the box of an SSN holds for one, also in the form of a phone number", async () => {
    const { values } = await shown(scanOf(boxed(SSN, "666-455-6789")));
    expect(values).toEqual(["[SSN-1] 666-455-6789"]);
  });

  it("change nothing in the text of a page beside its picture", async () => {
    const page = pageOf([[40, 100, 9, "2847 Stuart 5treet, Denver, C0 8O212, 720-555-O1O1"]]);
    const stamp = scanOf([[40, 300, 9, "RECEIVED"]]);
    const { layout } = mended({ ...page, words: [...page.words, ...stamp.words] });
    expect(layout.text).toContain("2847 Stuart 5treet, Denver, C0 8O212, 720-555-O1O1");
  });
});
