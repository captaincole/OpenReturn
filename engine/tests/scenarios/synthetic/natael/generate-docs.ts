/* Renders Natael's Schedule K-1 (Form 1065) into docs/: npx tsx tests/scenarios/synthetic/natael/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { scheduleK1Form1065Pdf } from "../../documents/scheduleK1Form1065.js";
import { bighornK1, NATAEL, NATAEL_TAX_YEAR } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const partner = {
  name: `${NATAEL.firstName} ${NATAEL.lastName}`,
  tin: "XXX-XX-8934",
  street: NATAEL.street,
  cityStateZip: `${NATAEL.city}, ${NATAEL.state} ${NATAEL.zip}`,
  entityType: "Individual",
};

const partnership = { street: "310 Gas Plant Road", cityStateZip: "Worland, WY 82401" };

async function main() {
  await mkdir(docsDir, { recursive: true });
  const name = "01-schedule-k1-bighorn-carbon-partners.pdf";
  const pdf = await scheduleK1Form1065Pdf(
    bighornK1,
    { partnership, irsCenter: "Ogden, UT", partner },
    NATAEL_TAX_YEAR,
  );
  await writeFile(join(docsDir, name), pdf);
  console.log(`✓ ${name} (${pdf.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
