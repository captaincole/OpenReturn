/* Renders the input documents into docs/: npx tsx tests/scenarios/synthetic/merise/generate-docs.ts */

import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { form1099BPdf, type BrokerStatementParties } from "../../documents/form1099B.js";
import { formW2Pdf } from "../../documents/formW2.js";
import { stockPlanSupplementPdf } from "../../documents/stockPlanSupplement.js";
import { MERISE, MERISE_STOCK_PLAN_SALES, MERISE_TAX_YEAR, meriseW2 } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const parties: BrokerStatementParties = {
  brokerName: "Windfinder Brokerage LLC",
  brokerStreet: "60 Harbor Exchange Plaza",
  brokerCityStateZip: "Chicago, IL 60606",
  brokerTin: "00-0001178",
  accountNumber: "WF-5520-118",
  recipientName: `${MERISE.taxpayer.firstName} ${MERISE.taxpayer.lastName}`,
  recipientTin: "***-**-1177",
  recipientStreet: MERISE.street,
  recipientCityStateZip: `${MERISE.city}, ${MERISE.state} ${MERISE.zip}`,
};

const sales = MERISE_STOCK_PLAN_SALES.map(({ sale }) => sale);

const documents = [
  { file: "01-w2-tremalking.pdf", pdf: formW2Pdf(meriseW2, { taxYear: MERISE_TAX_YEAR }) },
  { file: "02-1099-b-windfinder.pdf", pdf: form1099BPdf(sales, parties, MERISE_TAX_YEAR) },
  {
    file: "03-stock-plan-supplement.pdf",
    pdf: stockPlanSupplementPdf(MERISE_STOCK_PLAN_SALES, parties, MERISE_TAX_YEAR),
  },
];

async function main() {
  for (const { file, pdf } of documents) {
    const bytes = await pdf;
    await writeFile(join(docsDir, file), bytes);
    console.log(`✓ ${file} (${bytes.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
