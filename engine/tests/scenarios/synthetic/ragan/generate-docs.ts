/* Renders Ragan's Schedule K-1 (Form 1065) into docs/: npx tsx tests/scenarios/synthetic/ragan/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { scheduleK1Form1065Pdf } from "../../documents/scheduleK1Form1065.js";
import { RAGAN, RAGAN_TAX_YEAR, sonarK1 } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const partner = {
  name: `${RAGAN.firstName} ${RAGAN.lastName}`,
  tin: "XXX-XX-3523",
  street: RAGAN.street,
  cityStateZip: `${RAGAN.city}, ${RAGAN.state} ${RAGAN.zip}`,
  entityType: "Individual",
};

const partnership = { street: "3350 North Torrey Pines Court", cityStateZip: "La Jolla, CA 92037" };

async function main() {
  await mkdir(docsDir, { recursive: true });
  const name = "01-schedule-k1-torrey-pines-sonar-partners.pdf";
  const pdf = await scheduleK1Form1065Pdf(
    sonarK1,
    { partnership, irsCenter: "Ogden, UT", partner },
    RAGAN_TAX_YEAR,
  );
  await writeFile(join(docsDir, name), pdf);
  console.log(`✓ ${name} (${pdf.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
