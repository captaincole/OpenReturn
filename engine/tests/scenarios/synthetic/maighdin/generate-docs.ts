/* Renders the three Forms 8986 into docs/: npx tsx tests/scenarios/synthetic/maighdin/generate-docs.ts */

import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { form8986Pdf, type Form8986Partner } from "../../documents/form8986.js";
import { MAIGHDIN, MAIGHDIN_DOCUMENTS } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const partner: Form8986Partner = {
  firstName: MAIGHDIN.firstName,
  lastName: MAIGHDIN.lastName,
  street: MAIGHDIN.street,
  city: MAIGHDIN.city,
  state: MAIGHDIN.state,
  zip: MAIGHDIN.zip,
  tin: "***-**-8979",
  generalPartner: false,
};

async function main() {
  for (const { file, form } of MAIGHDIN_DOCUMENTS) {
    const pdf = await form8986Pdf(form, partner);
    await writeFile(join(docsDir, file), pdf);
    console.log(`✓ ${file} (${pdf.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
