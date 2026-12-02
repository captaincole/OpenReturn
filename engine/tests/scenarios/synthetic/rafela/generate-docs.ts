/* Renders Rafela's Schedule K-1 (Form 1065) into docs/: npx tsx tests/scenarios/synthetic/rafela/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { scheduleK1Form1065Pdf } from "../../documents/scheduleK1Form1065.js";
import { RAFELA, sandstoneK1 } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const partner = {
  name: `${RAFELA.taxpayer.firstName} ${RAFELA.taxpayer.lastName}`,
  tin: "XXX-XX-1341",
  street: RAFELA.street,
  cityStateZip: `${RAFELA.city}, ${RAFELA.state} ${RAFELA.zip}`,
  entityType: "Individual",
  domestic: true,
};

const partnership = { street: "3960 Howard Hughes Parkway", cityStateZip: "Las Vegas, NV 89169" };

async function main() {
  await mkdir(docsDir, { recursive: true });
  const name = "01-schedule-k1-sandstone-ridge-investors.pdf";
  const pdf = await scheduleK1Form1065Pdf(
    sandstoneK1,
    { partnership, irsCenter: "Ogden, UT", partner },
    2025,
  );
  await writeFile(join(docsDir, name), pdf);
  console.log(`✓ ${name} (${pdf.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
