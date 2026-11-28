/* Renders Chel's Schedule K-1 (Form 1065) into docs/: npx tsx tests/scenarios/synthetic/chel/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { scheduleK1Form1065Pdf } from "../../documents/scheduleK1Form1065.js";
import { CHEL, CHEL_TAX_YEAR, partnershipK1 } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const partner = {
  name: `${CHEL.firstName} ${CHEL.lastName}`,
  tin: "XXX-XX-8906",
  street: CHEL.street,
  cityStateZip: `${CHEL.city}, ${CHEL.state} ${CHEL.zip}`,
  entityType: "Individual",
};

const partnership = { street: "410 South Eddy Street", cityStateZip: "Fort Stockton, TX 79735" };

async function main() {
  await mkdir(docsDir, { recursive: true });
  const name = "01-schedule-k1-pecos-spirits-wholesale.pdf";
  const pdf = await scheduleK1Form1065Pdf(
    partnershipK1,
    { partnership, irsCenter: "Ogden, UT", partner },
    CHEL_TAX_YEAR,
  );
  await writeFile(join(docsDir, name), pdf);
  console.log(`✓ ${name} (${pdf.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
