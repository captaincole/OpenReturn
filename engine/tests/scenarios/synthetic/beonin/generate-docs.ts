/* Renders Beonin's Form 1098-C into docs/: npx tsx tests/scenarios/synthetic/beonin/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  form1098CPdf,
  type Form1098CBoxes,
  type Form1098CParties,
} from "../../documents/form1098C.js";
import { BEONIN, BEONIN_TAX_YEAR, CAR } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const parties: Form1098CParties = {
  doneeTin: "00-0001098",
  doneePhone: "(512) 555-0147",
  donorName: `${BEONIN.firstName} ${BEONIN.lastName}`,
  donorTin: "XXX-XX-8283",
  donorStreet: BEONIN.street,
  donorCityStateZip: `${BEONIN.city}, ${BEONIN.state} ${BEONIN.zip}`,
};

/* The boxes the donee prints that the gift fact does not keep: the sale on 04/02/2025, no goods or services. */
const boxes: Form1098CBoxes = {
  calendarYear: BEONIN_TAX_YEAR,
  box2a: "141,300",
  box2b: "2014",
  box2c: "Subaru",
  box2d: "Outback",
  box4a: true,
  box4b: "04/02/2025",
  box6a: false,
};

async function main() {
  await mkdir(docsDir, { recursive: true });
  const name = "01-1098-c-hill-country-wheels.pdf";
  const pdf = await form1098CPdf(CAR, parties, boxes);
  await writeFile(join(docsDir, name), pdf);
  console.log(`✓ ${name} (${pdf.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
