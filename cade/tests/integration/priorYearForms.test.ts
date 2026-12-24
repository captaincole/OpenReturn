import { PDFDocument, PDFTextField } from "@cantoo/pdf-lib";
import { readFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { asked, type Asked, importReturn, printed, setAnswer } from "./priorYearHarness";

/*
 * A whole return imported with REDACT_IDS on: the real IRS and FTB forms of a couple with
 * two children, filled by the engine and put in one file, as fields and as print. The
 * stand-in for the model reads only the text it is sent, line by line, as a person would.
 */

const DOCS = fileURLToPath(
  new URL("../../../engine/tests/scenarios/synthetic/ottilie/docs", import.meta.url),
);
const FORMS = ["1040", "Schedule3", "Form2441", "CA540"];

/* The forms hold numbers that were never issued. These could be: 400-00-0311 becomes 666-47-0311. */
const issued = (text: string) =>
  text.replace(
    /^400(-?)00(-?)(\d{4})$/,
    (_, first, second, last) => `666${first}47${second}${last}`,
  );
async function wholeReturn(isPrint: boolean): Promise<Uint8Array> {
  const whole = await PDFDocument.create();
  for (const form of FORMS) {
    const pdf = await PDFDocument.load(readFileSync(path.join(DOCS, `Ottilie-${form}-Golden.pdf`)));
    for (const field of pdf.getForm().getFields()) {
      if (field instanceof PDFTextField) field.setText(issued(field.getText() ?? ""));
    }
    if (isPrint) pdf.getForm().flatten();
    for (const page of await whole.copyPages(pdf, pdf.getPageIndices())) whole.addPage(page);
  }
  return whole.save();
}

const triage = ({ texts, pages }: Asked) => ({
  pages: pages.map((page, index) => {
    const text = texts[index + 1];
    /* Page 1 of a Form 1040 names many others: "from Form 2441, line 26". */
    const formCode = /U\.S\. Individual Income Tax Return|Form 1040 \(2025\)/.test(text)
      ? "form_1040"
      : /Form 540 2025 +Side|Side \d Form 540/.test(text)
        ? "form_540"
        : /Form 2441/.test(text)
          ? "form_2441"
          : /SCHEDULE 3/.test(text)
            ? "schedule_3"
            : "other";
    const jurisdiction = formCode === "form_540" ? "CA" : "federal";
    return { page, formCode, taxYear: 2025, jurisdiction, title: "" };
  }),
});

/* The columns of the line under the one that starts with these words. */
function under(text: string, label: string): string[] {
  const lines = text.split("\n").filter((line) => line.trim());
  const at = lines.findIndex((line) => line.trim().startsWith(label));
  return lines[at + 1].trim().split(/ {2,}/);
}
/* The columns of the line itself, after its label. */
function beside(text: string, label: string): string[] {
  const line = text.split("\n").find((each) => each.includes(label))!;
  return line
    .slice(line.indexOf(label) + label.length)
    .trim()
    .split(/ {2,}/);
}
/* The amount at the end of a line, after the line's number: "11a      95,000". */
function amounts(text: string, lines: Record<string, string>) {
  return Object.entries(lines).flatMap(([line, number]) => {
    const [, amount] = new RegExp(`(?:^| )${number} +(-?[\\d,]+)$`, "m").exec(text) ?? [];
    return amount && amount !== "0" ? [{ line, amount: Number(amount.replaceAll(",", "")) }] : [];
  });
}

const blank = { occupation: "", bornBeforeThreshold: "no", blind: "no" };
function readCore({ texts }: Asked) {
  const text = texts.slice(1).join("\n");
  const [firstName, lastName, ssn] = under(text, "Your first name and middle initial");
  const spouse = under(text, "If joint return, spouse’s first name");
  const firstNames = beside(text, "(1) First name");
  const [lastNames, numbers] = [beside(text, "(2) Last name"), beside(text, "(3) SSN")];
  const relations = beside(text, "(4) Relationship");
  const [, city, state, zip] = /^ *(\S+) +([A-Z]{2}) +(\[ZIP-\d+\])/m.exec(text)!;
  return {
    returnYear: 2025,
    filingStatus: /\[x\] Married filing jointly/.test(text) ? "married_filing_jointly" : "unknown",
    taxpayer: { firstName, lastName, ssn, ...blank },
    spouse: { firstName: spouse[0], lastName: spouse[1], ssn: spouse[2], ...blank },
    address: { street: "", apt: "", city, state, zip },
    dependents: firstNames.map((name, index) => ({
      firstName: name,
      lastName: lastNames[index],
      ssn: numbers[index],
      relationship: relations[index],
      childTaxCredit: "yes",
      creditForOtherDependents: "unknown",
    })),
    spouseItemizesSeparate: "unknown",
    digitalAssets: /\[x\] No$/m.test(text) ? "no" : "unknown",
    itemized: "no",
    filedForm2555: "unknown",
    preparerName: "",
    form1040Lines: amounts(text, {
      ...{ line1z: "1z", line2b: "2b", line9: "9", line11: "11a", line12: "12e", line15: "15" },
      ...{ line16: "16", line19: "19", line20: "20", line22: "22", line24: "24", line34: "34" },
    }),
    schedule2Lines: [],
    schedule3Lines: amounts(text, { line2: "2" }).map(({ amount }) => ({ line: "line8", amount })),
  };
}

const readCalifornia = ({ texts }: Asked) => ({
  returnYear: 2025,
  returnForm: "540",
  filingStatus: /2 \[x\] Married\/RDP filing jointly/.test(texts.join("\n"))
    ? "married_filing_jointly"
    : "unknown",
  form540Lines: amounts(texts.join("\n").replaceAll(" . 00", ""), { line71: "• 71" }),
  ...{ caCapitalLossCarryover: null, ftb3526Line7: null, caAmt: null },
  ...{ caAmtCreditCarryover: null, ftb3805vCarryovers: [] },
});

/* A care provider stands at the start of a line, before the street. */
const readEntities = ({ texts }: Asked) => ({
  ...{ k1s: [], rentals: [], businesses: [], interestPayers: [], dividendPayers: [] },
  childcareProviders: [...texts.join("\n").matchAll(/^ *(\S+(?: \S+)*?) +\[ADDR-\d+\], /gm)].map(
    ([, name]) => name,
  ),
  ...{ hasHouseholdEmployee: "unknown", hasForeignAccounts: "unknown" },
});

/* A page the stand-in can't read is this test's fault, and the import would only say "TypeError". */
let fault: unknown;
function reader(request: Asked): unknown {
  try {
    return answerTo(request);
  } catch (error) {
    fault ??= error;
    throw error;
  }
}
function answerTo(request: Asked): unknown {
  if (request.step === "triage") return triage(request);
  if (request.texts[0].includes("form_540")) return readCalifornia(request);
  return request.texts[0].includes("form_2441") ? readEntities(request) : readCore(request);
}

/* The county stays: a rule may turn on it. Theirs is called as their city. */
const PRIVATE =
  /666-?47-?03\d\d|12-?3456783|Ottilie|Quintana|Rafael|Mateo|\bInes\b|Varela|Lupe|Arroyo|Sunflower|Almond|Blossom|Fig Garden|93704|93705|555-?0110|06.21.1989|02.11.1987/i;
const FORM_1040 = {
  returnYear: 2025,
  filingStatus: "married_filing_jointly",
  itemized: false,
  digitalAssets: false,
  taxpayer: {
    ...{ firstName: "Ottilie", lastName: "Quintana", ssn: "666470311" },
    ...{ bornBeforeThreshold: false, blind: false },
  },
  spouse: {
    ...{ firstName: "Rafael", lastName: "Quintana", ssn: "666470312" },
    ...{ bornBeforeThreshold: false, blind: false },
  },
  address: { city: "Fresno", state: "CA", zip: "93704" },
  dependents: [
    ["Mateo", "Quintana", "666470313", "Son"],
    ["Ines", "Varela", "666470314", "Stepdaughter"],
  ].map(([firstName, lastName, ssn, relationship]) => ({
    ...{ firstName, lastName, ssn, relationship, childTaxCredit: true },
  })),
  lines: {
    ...{ line1z: 94650, line2b: 350, line9: 95000, line11: 95000, line12: 31500, line15: 63500 },
    ...{ line16: 7146, line19: 4400, line20: 760, line22: 1986, line24: 1986, line34: 4014 },
  },
};

const connect = vi.spyOn(net.Socket.prototype, "connect");
afterEach(() => expect(connect).not.toHaveBeenCalled());

describe("the forms of a whole return, REDACT_IDS on", () => {
  it.each([
    ["with its fields", false],
    ["printed to a new file", true],
  ])(
    "is read %s, goes out with tokens and is stored as it was filed",
    async (_, isPrint) => {
      setAnswer(reader);
      const { run, facts } = await importReturn(await wholeReturn(isPrint));
      if (fault) throw fault;
      expect(run).toMatchObject({ status: "completed", error: null });
      expect(run.warnings.filter((line) => !line.startsWith("Detected tax year"))).toEqual([]);
      /* Every page of the file was read and sent once to be sorted. */
      const sorted = asked.filter(({ step }) => step === "triage").flatMap(({ pages }) => pages);
      expect(sorted.sort((left, right) => left - right)).toEqual(
        Array.from({ length: run.pageCount! }, (__, index) => index + 1),
      );
      for (const { body } of asked) expect(body).not.toMatch(PRIVATE);
      expect(facts.get("prior_year_return.form_1040")).toEqual(FORM_1040);
      expect(facts.get("prior_year_return.form_540")).toMatchObject({ lines: { line71: 2200 } });
      expect(facts.get("prior_year_return.recurring_sources")).toMatchObject({
        childcareProviders: ["Sunflower Hill Preschool", "Lupe Arroyo"],
      });
      expect(printed).toEqual([]);
    },
    60_000,
  );
});
