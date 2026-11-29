/* Renders Fera's two Schedules K-1 (Form 1120-S) into docs/: npx tsx tests/scenarios/synthetic/fera/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { SCorporationK1FactValue } from "../../../../src/facts/index.js";
import { scheduleK1Form1120SPdf } from "../../documents/scheduleK1Form1120S.js";
import { clinicK1, FERA, FERA_TAX_YEAR, wealthK1 } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const shareholder = {
  name: `${FERA.firstName} ${FERA.lastName}`,
  tin: "XXX-XX-8995",
  street: FERA.street,
  cityStateZip: `${FERA.city}, ${FERA.state} ${FERA.zip}`,
  entityType: "Individual",
};

const K1S: Array<[string, SCorporationK1FactValue, string]> = [
  ["01-schedule-k1-lakeline-physical-therapy.pdf", clinicK1, "11200 Lakeline Boulevard"],
  ["02-schedule-k1-hill-country-wealth-partners.pdf", wealthK1, "401 W 5th Street"],
];

async function main() {
  await mkdir(docsDir, { recursive: true });
  for (const [name, k1, street] of K1S) {
    const pdf = await scheduleK1Form1120SPdf(
      k1,
      {
        corporation: { street, cityStateZip: "Austin, TX 78701" },
        irsCenter: "Ogden, UT",
        shareholder,
      },
      FERA_TAX_YEAR,
    );
    await writeFile(join(docsDir, name), pdf);
    console.log(`✓ ${name} (${pdf.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
