/* Renders the two futures 1099-Bs into docs/: npx tsx tests/scenarios/synthetic/jaichim/generate-docs.ts */

import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { form1099BFuturesPdf } from "../../documents/form1099BFutures.js";
import { JAICHIM, JAICHIM_TAX_YEAR, cedarRidge, saltmarsh } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const recipient = {
  recipientName: `${JAICHIM.firstName} ${JAICHIM.lastName}`,
  recipientTin: "***-**-6782",
  recipientStreet: JAICHIM.street,
  recipientCityStateZip: `${JAICHIM.city}, ${JAICHIM.state} ${JAICHIM.zip}`,
};

const documents = [
  {
    file: "01-1099-b-cedar-ridge-futures.pdf",
    form: cedarRidge,
    payer: {
      payerStreet: "300 S Riverside Plaza, Suite 1400",
      payerCityStateZip: "Chicago, IL 60606",
      payerTin: "00-0006785",
    },
  },
  {
    file: "02-1099-b-saltmarsh-clearing.pdf",
    form: saltmarsh,
    payer: {
      payerStreet: "18 Harborview Court",
      payerCityStateZip: "Galveston, TX 77550",
      payerTin: "00-0006786",
    },
  },
];

async function main() {
  for (const { file, form, payer } of documents) {
    const pdf = await form1099BFuturesPdf(form, { ...payer, ...recipient }, JAICHIM_TAX_YEAR);
    await writeFile(join(docsDir, file), pdf);
    console.log(`✓ ${file} (${pdf.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
