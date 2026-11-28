/* Renders Edelle's Schedule K-1 (Form 1065) into docs/: npx tsx tests/scenarios/synthetic/edelle/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { scheduleK1Form1065Pdf } from "../../documents/scheduleK1Form1065.js";
import { buildersK1, EDELLE, EDELLE_TAX_YEAR } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const partner = {
  name: `${EDELLE.firstName} ${EDELLE.lastName}`,
  tin: "XXX-XX-8908",
  street: EDELLE.street,
  cityStateZip: `${EDELLE.city}, ${EDELLE.state} ${EDELLE.zip}`,
  entityType: "Individual",
};

const partnership = { street: "3300 Loop 337", cityStateZip: "New Braunfels, TX 78130" };

async function main() {
  await mkdir(docsDir, { recursive: true });
  const name = "01-schedule-k1-guadalupe-bend-builders.pdf";
  const pdf = await scheduleK1Form1065Pdf(
    buildersK1,
    { partnership, irsCenter: "Ogden, UT", partner },
    EDELLE_TAX_YEAR,
  );
  await writeFile(join(docsDir, name), pdf);
  console.log(`✓ ${name} (${pdf.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
