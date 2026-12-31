/* Renders the five issuer-layout PDFs into docs/: npx tsx tests/scenarios/issuer-layouts/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DISTRIBUTIONS,
  INTEREST,
  MORTGAGE,
  PARTIES,
} from "../../unit/documents/householdValues.js";
import { W2, W2_OPTIONS } from "../../unit/documents/w2Values.js";
import { bankInterestLetterPdf } from "../documents/bankInterestLetter.js";
import { custodianStatementPdf } from "../documents/custodianStatement.js";
import { formW2FourUpPdf } from "../documents/formW2FourUp.js";
import { formW2StackedPdf } from "../documents/formW2Stacked.js";
import { mortgageServicerLetterPdf } from "../documents/mortgageServicerLetter.js";
import { ISSUER_LAYOUTS_TAX_YEAR } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

async function main() {
  await mkdir(docsDir, { recursive: true });
  const files: Array<[string, Promise<Uint8Array>]> = [
    ["01-larkmoor-w2-four-up.pdf", formW2FourUpPdf(W2, W2_OPTIONS)],
    ["02-larkmoor-w2-stacked.pdf", formW2StackedPdf(W2, W2_OPTIONS)],
    [
      "03-first-prairie-bank-interest-letter.pdf",
      bankInterestLetterPdf(INTEREST, PARTIES, ISSUER_LAYOUTS_TAX_YEAR),
    ],
    [
      "04-oakhaven-custodian-1099-r.pdf",
      custodianStatementPdf(DISTRIBUTIONS, PARTIES, ISSUER_LAYOUTS_TAX_YEAR),
    ],
    ["05-bluestem-mortgage-servicer-1098.pdf", mortgageServicerLetterPdf(MORTGAGE)],
  ];
  for (const [name, pdfPromise] of files) {
    const pdf = await pdfPromise;
    await writeFile(join(docsDir, name), pdf);
    console.log(`✓ ${name} (${pdf.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
