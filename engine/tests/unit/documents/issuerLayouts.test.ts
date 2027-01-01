/* Each layout of an issuer draws its page from the values, and refuses values that do not add up. */

import { PDFArray, PDFDocument, PDFRawStream, decodePDFRawStream } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import { bankInterestLetterPdf } from "../../scenarios/documents/bankInterestLetter.js";
import { custodianStatementPdf } from "../../scenarios/documents/custodianStatement.js";
import { formW2FourUpPdf } from "../../scenarios/documents/formW2FourUp.js";
import { formW2StackedPdf } from "../../scenarios/documents/formW2Stacked.js";
import { mortgageServicerLetterPdf } from "../../scenarios/documents/mortgageServicerLetter.js";
import { DISTRIBUTIONS, INTEREST, MORTGAGE, PARTIES } from "./householdValues.js";
import { W2, W2_OPTIONS } from "./w2Values.js";

/* The texts of a one-page PDF, in the order they were drawn. */
async function textsOf(pdf: Uint8Array): Promise<string[]> {
  const pages = (await PDFDocument.load(pdf)).getPages();
  expect(pages).toHaveLength(1);
  const contents = pages[0].node.Contents();
  const streams = contents instanceof PDFArray ? contents.asArray() : [contents];
  const commands = streams
    .map((ref) => pages[0].doc.context.lookup(ref) as PDFRawStream)
    .map((stream) => Buffer.from(decodePDFRawStream(stream).decode()).toString("latin1"))
    .join("\n");
  const texts = [...commands.matchAll(/<([0-9A-F]*)> Tj/g)];
  return texts.map(([, hex]) => Buffer.from(hex, "hex").toString("latin1"));
}

const MADE_UP = "Made-up document for software tests. Not a real person, business or tax form.";

describe("the layouts of issuers", () => {
  it("draws four copies of a W-2 on a sheet, each with a masked SSN", async () => {
    const texts = await textsOf(await formW2FourUpPdf(W2, W2_OPTIONS));
    for (const amount of ["87034.80", "9842.16", "88534.80"])
      expect(texts.filter((text) => text === amount)).toHaveLength(4);
    expect(texts.filter((text) => text === "XXX-XX-8801")).toHaveLength(4);
    expect(texts).not.toContain("400-00-8801");
    expect(texts).toContain(MADE_UP);
    const box12 = [...W2.box12!, { code: "AA", amount: 100 }];
    await expect(formW2FourUpPdf({ ...W2, box12 })).rejects.toThrow("box12 has 5 entries");
  });

  it("draws a W-2 with a summary that ends at its boxes", async () => {
    const texts = await textsOf(await formW2StackedPdf(W2, W2_OPTIONS));
    expect(texts).toEqual(expect.arrayContaining(["98,400.00", "Reported W-2 wages", MADE_UP]));
    /* Boxes 1 and 16: in the summary and on both copies. */
    expect(texts.filter((text) => text === "87,034.80")).toHaveLength(3);
    expect(texts.filter((text) => text === "88,534.80")).toHaveLength(3);
    const earnings = { grossPay: 98400 };
    await expect(formW2StackedPdf(W2, { earnings })).rejects.toThrow("the summary adds up to");
  });

  it("draws a bank's letter with a line for each account", async () => {
    const texts = await textsOf(await bankInterestLetterPdf(INTEREST, PARTIES, 2025));
    const lines = ["1,688.41", "1,212.04", "12.32", "$2,912.77", "XXX-XX-8801", MADE_UP];
    expect(texts).toEqual(expect.arrayContaining(lines));
    await expect(bankInterestLetterPdf({ ...INTEREST, box1: 2900 }, PARTIES, 2025)).rejects.toThrow(
      "the accounts add up to",
    );
  });

  it("draws a custodian's statement with a block for each distribution", async () => {
    const texts = await textsOf(await custodianStatementPdf(DISTRIBUTIONS, PARTIES, 2025));
    const lines = ["Distribution 3 of 3", "$24,000.00", "$50,000.00", "03/14/2025", MADE_UP];
    expect(texts).toEqual(expect.arrayContaining(lines));
  });

  it("draws a servicer's statement with escrow and principal", async () => {
    const texts = await textsOf(await mortgageServicerLetterPdf(MORTGAGE));
    const lines = ["$32,118.44", "$11,482.60", "$536,307.69", "XXX-XX-8801", MADE_UP];
    expect(texts).toEqual(expect.arrayContaining(lines));
    const { account } = MORTGAGE;
    const escrow = { ...account.escrow, ending: 4000 };
    await expect(
      mortgageServicerLetterPdf({ ...MORTGAGE, account: { ...account, escrow } }),
    ).rejects.toThrow("escrow adds up to 4223.55");
    const principal = { ...account.principal, ending: 536000 };
    await expect(
      mortgageServicerLetterPdf({ ...MORTGAGE, account: { ...account, principal } }),
    ).rejects.toThrow("principal adds up to 536307.69");
  });
});
