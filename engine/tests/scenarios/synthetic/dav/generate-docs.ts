/* Renders Dav's Schedule K-1 (Form 1065) into docs/: npx tsx tests/scenarios/synthetic/dav/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { scheduleK1Form1065Pdf } from "../../documents/scheduleK1Form1065.js";
import { DAV, DAV_TAX_YEAR, outfitterK1 } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const partner = {
  name: `${DAV.taxpayer.firstName} ${DAV.taxpayer.lastName}`,
  tin: "XXX-XX-8994",
  street: DAV.street,
  cityStateZip: `${DAV.city}, ${DAV.state} ${DAV.zip}`,
  entityType: "Individual",
};

const partnership = { street: "1600 Galena Creek Road", cityStateZip: "Reno, NV 89511" };

async function main() {
  await mkdir(docsDir, { recursive: true });
  const name = "01-schedule-k1-galena-creek-outfitters.pdf";
  const pdf = await scheduleK1Form1065Pdf(
    outfitterK1,
    { partnership, irsCenter: "Ogden, UT", partner },
    DAV_TAX_YEAR,
  );
  await writeFile(join(docsDir, name), pdf);
  console.log(`✓ ${name} (${pdf.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
