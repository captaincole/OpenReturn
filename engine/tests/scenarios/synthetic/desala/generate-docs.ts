/* Renders the REIT fund's 1099-DIV into docs/: npx tsx tests/scenarios/synthetic/desala/generate-docs.ts */

import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { form1099DivPdf } from "../../documents/form1099Div.js";
import { DESALA, DESALA_TAX_YEAR, reitFundDividends } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

async function main() {
  const name = "01-1099-div-larkfield-realty.pdf";
  const pdf = await form1099DivPdf(
    reitFundDividends,
    {
      payerStreet: "PO Box 7720",
      payerCityStateZip: "Kansas City, MO 64105",
      recipientName: `${DESALA.taxpayer.firstName} ${DESALA.taxpayer.lastName}`,
      recipientTin: "***-**-8995",
      recipientStreet: DESALA.street,
      recipientCityStateZip: `${DESALA.city}, ${DESALA.state} ${DESALA.zip}`,
      accountNumber: "LRIF-55018",
    },
    DESALA_TAX_YEAR,
  );
  await writeFile(join(docsDir, name), pdf);
  console.log(`✓ ${name} (${pdf.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
