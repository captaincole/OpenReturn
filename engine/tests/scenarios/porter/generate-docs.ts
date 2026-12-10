/* Renders Porter's synthetic input documents into docs/: npx tsx tests/scenarios/porter/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { form1098Pdf } from "../documents/form1098.js";
import { form1099IntPdf } from "../documents/form1099Int.js";
import { formW2Pdf } from "../documents/formW2.js";
import {
  PORTER_INTEREST,
  PORTER_MORTGAGE,
  PORTER_TAX_YEAR,
  PORTER_TAXPAYER,
  PORTER_W2_PRIMARY,
  PORTER_W2_SECONDARY,
} from "./facts.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = join(HERE, "docs");

const RECIPIENT_CITY_STATE_ZIP = `${PORTER_TAXPAYER.address.city}, ${PORTER_TAXPAYER.address.state} ${PORTER_TAXPAYER.address.zip}`;
const RECIPIENT_NAME = `${PORTER_TAXPAYER.firstName} ${PORTER_TAXPAYER.lastName}`;

async function main() {
  await mkdir(DOCS_DIR, { recursive: true });

  const w2Primary = await formW2Pdf(PORTER_W2_PRIMARY, {
    taxYear: PORTER_TAX_YEAR,
    employerStateId: "101-0001-1",
  });
  await writeFile(join(DOCS_DIR, "01-university-employer-w2.pdf"), w2Primary);

  const w2Secondary = await formW2Pdf(PORTER_W2_SECONDARY, {
    taxYear: PORTER_TAX_YEAR,
    employerStateId: "102-0002-2",
  });
  await writeFile(join(DOCS_DIR, "02-second-employer-w2.pdf"), w2Secondary);

  const intDoc = await form1099IntPdf(
    PORTER_INTEREST,
    {
      payerStreet: "300 Harbor Blvd",
      payerCityStateZip: "Irvine, CA 92612",
      recipientName: RECIPIENT_NAME,
      recipientTin: PORTER_TAXPAYER.ssn,
      recipientStreet: PORTER_TAXPAYER.address.line1,
      recipientCityStateZip: RECIPIENT_CITY_STATE_ZIP,
      accountNumber: "PSB-0103",
    },
    PORTER_TAX_YEAR,
  );
  await writeFile(join(DOCS_DIR, "03-pacific-savings-1099-int.pdf"), intDoc);

  const f1098Doc = await form1098Pdf({
    taxYear: PORTER_TAX_YEAR,
    lenderName: PORTER_MORTGAGE.lenderName,
    lenderTin: PORTER_MORTGAGE.lenderTin,
    lenderStreet: PORTER_MORTGAGE.lenderStreet,
    lenderCityStateZip: PORTER_MORTGAGE.lenderCityStateZip,
    borrowerName: RECIPIENT_NAME,
    borrowerTin: PORTER_TAXPAYER.ssn,
    borrowerStreet: PORTER_TAXPAYER.address.line1,
    borrowerCityStateZip: RECIPIENT_CITY_STATE_ZIP,
    accountNumber: "CHM-0104",
    box1: PORTER_MORTGAGE.box1,
    box2: PORTER_MORTGAGE.box2,
    box3: PORTER_MORTGAGE.box3,
    box7SameAddress: true,
  });
  await writeFile(join(DOCS_DIR, "04-coastal-home-1098.pdf"), f1098Doc);

  console.log("Wrote 4 input PDFs to", DOCS_DIR);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
