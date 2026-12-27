import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { createCanvas } from "@napi-rs/canvas";
import net from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { followReadHere } from "../../src/mastra/redact/setting";
import { readFiledReturn } from "../../src/mastra/workflows/ingestPriorReturn/readFiledReturn";
import type { ReaderTools } from "../../src/mastra/workflows/ingestPriorReturn/readerTools";

/* A filed return with both kinds of page, just as the app hands it to the reader. */
type Drawn = string[] | { picture: string };

async function pdfOf(pages: Drawn[]): Promise<PDFDocument> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const drawn of pages) {
    const page = pdf.addPage([612, 792]);
    if (Array.isArray(drawn)) {
      drawn.forEach((line, index) =>
        page.drawText(line, { x: 40, y: 740 - 18 * index, size: 10, font }),
      );
      continue;
    }
    const canvas = createCanvas(612, 200);
    canvas.getContext("2d").fillText(drawn.picture, 10, 50);
    const png = await pdf.embedPng(canvas.toBuffer("image/png"));
    page.drawImage(png, { x: 0, y: 0, width: 612, height: 792 });
  }
  return pdf;
}

const [ROWAN, IMKE, WREN] = ["666-47-3826", "666-12-3456", "666 55 1212"];
const [KELP, ROUTING, ACCOUNT] = ["98-7654321", "021000021", "4455667788"];
const NUMBERS = [ROWAN, IMKE, WREN, KELP, ROUTING, ACCOUNT];

const COVER = ["Your 2024 tax return is enclosed. Please keep this copy for your records."];
const FORM_1040 = [
  "Form 1040 U.S. Individual Income Tax Return 2024",
  "Filing status: [x] Married filing jointly",
  `Rowan Ashgrove   Your social security number ${ROWAN}`,
  `Imke Ashgrove   Spouse's social security number ${IMKE}`,
  `Dependents: Wren Ashgrove   Social security number ${WREN}   Daughter`,
  "11 Adjusted gross income 481,105.",
  `35b Routing number ${ROUTING}   35d Account number ${ACCOUNT}`,
];
const SCHEDULE_E = [
  "Schedule E (Form 1040) 2024 Supplemental Income and Loss, page 2",
  `Part II   28 A   Tidewater Kelp Partners LP   Employer identification number ${KELP}`,
  "Passive loss not allowed 1,250.",
];
const SCAN: Drawn = { picture: `Form 4562, SSN ${ROWAN}` };

const unknown = { bornBeforeThreshold: "unknown", blind: "unknown", occupation: "" };
const nobody = { firstName: "", lastName: "", ssn: "", ...unknown };
const core = (more: object) => ({
  returnYear: 2024,
  filingStatus: "married_filing_jointly",
  taxpayer: nobody,
  spouse: nobody,
  address: { street: "", apt: "", city: "", state: "", zip: "" },
  dependents: [],
  spouseItemizesSeparate: "unknown",
  digitalAssets: "unknown",
  itemized: "unknown",
  filedForm2555: "unknown",
  preparerName: "",
  form1040Lines: [{ line: "line11", amount: 481105 }],
  schedule2Lines: [],
  schedule3Lines: [],
  ...more,
});
const entities = (more: object) => ({
  k1s: [],
  rentals: [],
  businesses: [],
  interestPayers: [],
  dividendPayers: [],
  childcareProviders: [],
  hasHouseholdEmployee: "unknown",
  hasForeignAccounts: "unknown",
  ...more,
});

const filename = "filed.pdf";
const connect = vi.spyOn(net.Socket.prototype, "connect");
afterEach(() => {
  followReadHere(false);
  expect(connect).not.toHaveBeenCalled();
});

function reader(readsPdf: boolean) {
  const ask = vi.fn<ReaderTools["ask"]>();
  const renderPages = vi.fn<ReaderTools["renderPages"]>(async (_, pages) =>
    pages.map((page) => ({ page, base64Png: "picture of page " + page })),
  );
  const tools: ReaderTools = { readsPdf, renderPages, ask: ask as ReaderTools["ask"] };
  return { tools, ask, renderPages };
}

describe("reading a filed return with local reading on", () => {
  it.each([
    { title: "a text PDF", pages: [FORM_1040, SCHEDULE_E] },
    { title: "a scan", pages: [SCAN] },
    { title: "a mix of text and scans", pages: [COVER, FORM_1040, SCAN, SCHEDULE_E] },
  ])("refuses $title without starting work or sending pages", async ({ pages }) => {
    followReadHere(true);
    const bytes = await (await pdfOf(pages)).save();
    for (const native of [true, false]) {
      const { tools, ask, renderPages } = reader(native);
      const onStage = vi.fn();
      const reading = readFiledReturn({ tools, bytes, filename: ROWAN + ".pdf", onStage });
      await expect(reading).rejects.toThrow(
        /Read documents on this computer.*enter the amounts manually/,
      );
      const error = await reading.catch((fault: Error) => String(fault));
      for (const value of NUMBERS) expect(error).not.toContain(value);
      expect(onStage).not.toHaveBeenCalled();
      expect(renderPages).not.toHaveBeenCalled();
      expect(ask).not.toHaveBeenCalled();
    }
  });

  it("refuses before parsing even a damaged file", async () => {
    followReadHere(true);
    const { tools, ask, renderPages } = reader(true);
    await expect(readFiledReturn({ tools, bytes: new Uint8Array(), filename })).rejects.toThrow(
      /Read documents on this computer/,
    );
    expect(ask).not.toHaveBeenCalled();
    expect(renderPages).not.toHaveBeenCalled();
  });

  it("does not start extraction if local reading is turned on after triage", async () => {
    followReadHere(false);
    const { tools, ask, renderPages } = reader(true);
    const bytes = await (await pdfOf([FORM_1040])).save();
    ask.mockResolvedValueOnce({
      output: { pages: [{ page: 1, formCode: "form_1040", taxYear: 2024 }] },
      inputTokens: 10,
      outputTokens: 5,
    });
    const reading = readFiledReturn({
      tools,
      bytes,
      filename,
      onStage: ({ stage }) => {
        if (stage === "forms") followReadHere(true);
      },
    });
    await expect(reading).rejects.toThrow(/Read documents on this computer/);
    expect(ask).toHaveBeenCalledOnce();
    expect(renderPages).toHaveBeenCalledOnce();
  });
});

/* Script the same structured answers whether extraction uses PDF slices or pictures. */
describe("reading a filed return with local reading off", () => {
  it.each([true, false])(
    "keeps scans, page numbers, amounts and carryovers (native PDF %s)",
    async (native) => {
      followReadHere(false);
      const bytes = await (await pdfOf([COVER, FORM_1040, SCAN, SCHEDULE_E])).save();
      const { tools, ask, renderPages } = reader(native);
      const onStage = vi.fn();
      const answers = {
        "prior-year-triage": {
          pages: ["boilerplate", "form_1040", "form_4562", "schedule_e"].map((formCode, index) => ({
            page: index + 1,
            formCode,
            taxYear: 2024,
            jurisdiction: "federal",
            title: formCode,
          })),
        },
        "prior-year-federal_core": core({
          taxpayer: { ...nobody, firstName: "Rowan", lastName: "Ashgrove", ssn: ROWAN },
          spouse: { ...nobody, ssn: IMKE },
          dependents: [
            {
              firstName: "Wren",
              lastName: "Ashgrove",
              ssn: WREN,
              relationship: "Daughter",
              childTaxCredit: "unknown",
              creditForOtherDependents: "unknown",
            },
          ],
        }),
        "prior-year-federal_entities": entities({
          k1s: [
            {
              entityName: "Tidewater Kelp Partners LP",
              ein: KELP,
              entityType: "1065",
              finalInPriorYear: "unknown",
              endingBasis: null,
              suspendedBasisLoss: null,
              suspendedAtRiskLoss: null,
              suspendedPassiveLoss: 1250,
            },
          ],
        }),
      };
      ask.mockImplementation(async ({ name, schema }) => ({
        output: schema.parse(answers[name as keyof typeof answers]),
        inputTokens: 10,
        outputTokens: 5,
      }));
      const result = await readFiledReturn({ tools, bytes, filename, expectedYear: 2024, onStage });
      expect(result).toMatchObject({
        returnYear: 2024,
        pageCount: 4,
        formsDetected: ["form_1040", "form_4562", "schedule_e"],
        warnings: [],
        tokens: { input: 30, output: 15 },
      });
      expect(onStage.mock.calls.map(([stage]) => stage)).toEqual([
        { stage: "pages", done: 0, total: 4 },
        { stage: "pages", done: 4, total: 4 },
        { stage: "forms", done: 0, total: 2 },
        { stage: "forms", done: 1, total: 2 },
        { stage: "forms", done: 2, total: 2 },
      ]);
      expect(renderPages).toHaveBeenCalledTimes(native ? 1 : 3);
      expect(renderPages).toHaveBeenNthCalledWith(1, bytes, [1, 2, 3, 4], 0.9);
      const facts = new Map(result.facts.map(({ key, value }) => [key, value]));
      expect(facts.get("prior_year_return.form_1040")).toEqual({
        returnYear: 2024,
        filingStatus: "married_filing_jointly",
        taxpayer: { firstName: "Rowan", lastName: "Ashgrove", ssn: ROWAN },
        spouse: { ssn: IMKE },
        dependents: [
          { firstName: "Wren", lastName: "Ashgrove", ssn: WREN, relationship: "Daughter" },
        ],
        lines: { line11: 481105 },
      });
      expect(facts.get("prior_year_return.entity_carryovers")).toMatchObject({
        k1s: [{ entityName: "Tidewater Kelp Partners LP", ein: KELP, suspendedPassiveLoss: 1250 }],
      });
    },
  );
});
