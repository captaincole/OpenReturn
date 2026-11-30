/* Renders the Schedule K-1 (Form 1120-S) into docs/: npx tsx tests/scenarios/synthetic/coiren/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { scheduleK1Form1120SPdf } from "../../documents/scheduleK1Form1120S.js";
import { COIREN, COIREN_TAX_YEAR, binderyK1 } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const cityStateZip = `${COIREN.city}, ${COIREN.state} ${COIREN.zip}`;

async function main() {
  const pdf = await scheduleK1Form1120SPdf(
    binderyK1,
    {
      corporation: { street: "77 Binder's Row", cityStateZip },
      irsCenter: "Ogden, UT",
      shareholder: {
        name: `${COIREN.taxpayer.firstName} ${COIREN.taxpayer.lastName}`,
        tin: "XXX-XX-7203",
        street: COIREN.street,
        cityStateZip,
        entityType: "Individual",
      },
    },
    COIREN_TAX_YEAR,
  );
  await mkdir(docsDir, { recursive: true });
  const name = "01-schedule-k1-shadar-bindery.pdf";
  await writeFile(join(docsDir, name), pdf);
  console.log(`✓ ${name} (${pdf.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
