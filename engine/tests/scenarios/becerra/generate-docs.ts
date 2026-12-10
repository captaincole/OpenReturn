/* Renders Becerra's synthetic input documents into docs/: npx tsx tests/scenarios/becerra/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { form1099DivPdf } from "../documents/form1099Div.js";
import { form1099IntPdf } from "../documents/form1099Int.js";
import { form1099RPdf } from "../documents/form1099R.js";
import { form1099SPdf } from "../documents/form1099S.js";
import { formW2Pdf } from "../documents/formW2.js";
import {
  BECERRA_1099_S,
  BECERRA_DIVIDENDS,
  BECERRA_INTEREST,
  BECERRA_PENSION,
  BECERRA_SPOUSE,
  BECERRA_TAX_YEAR,
  BECERRA_TAXPAYER,
  BECERRA_W2_CAROLYN,
  BECERRA_W2_XAVIER,
} from "./facts.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = join(HERE, "docs");

const CITY_STATE_ZIP = `${BECERRA_TAXPAYER.address.city}, ${BECERRA_TAXPAYER.address.state} ${BECERRA_TAXPAYER.address.zip}`;
const JOINT_NAME = `${BECERRA_TAXPAYER.firstName} ${BECERRA_TAXPAYER.lastName} & ${BECERRA_SPOUSE.firstName} ${BECERRA_SPOUSE.lastName}`;
const TAXPAYER_NAME = `${BECERRA_TAXPAYER.firstName} ${BECERRA_TAXPAYER.lastName}`;

async function main() {
  await mkdir(DOCS_DIR, { recursive: true });

  await writeFile(
    join(DOCS_DIR, "01-public-sector-employer-w2.pdf"),
    await formW2Pdf(BECERRA_W2_XAVIER, { taxYear: BECERRA_TAX_YEAR }),
  );
  await writeFile(
    join(DOCS_DIR, "02-medical-group-employer-w2.pdf"),
    await formW2Pdf(BECERRA_W2_CAROLYN, { taxYear: BECERRA_TAX_YEAR }),
  );

  await writeFile(
    join(DOCS_DIR, "03-sierra-savings-1099-int.pdf"),
    await form1099IntPdf(
      BECERRA_INTEREST,
      {
        payerStreet: "100 River Plaza",
        payerCityStateZip: "Sacramento, CA 95814",
        recipientName: JOINT_NAME,
        recipientTin: BECERRA_TAXPAYER.ssn,
        recipientStreet: BECERRA_TAXPAYER.address.line1,
        recipientCityStateZip: CITY_STATE_ZIP,
        accountNumber: "SSB-0303",
      },
      BECERRA_TAX_YEAR,
    ),
  );

  await writeFile(
    join(DOCS_DIR, "04-capitol-brokerage-1099-div.pdf"),
    await form1099DivPdf(
      BECERRA_DIVIDENDS,
      {
        payerStreet: "200 Market Plaza",
        payerCityStateZip: "Sacramento, CA 95814",
        recipientName: JOINT_NAME,
        recipientTin: BECERRA_TAXPAYER.ssn,
        recipientStreet: BECERRA_TAXPAYER.address.line1,
        recipientCityStateZip: CITY_STATE_ZIP,
        accountNumber: "CB-0304",
      },
      BECERRA_TAX_YEAR,
    ),
  );

  await writeFile(
    join(DOCS_DIR, "05-public-retirement-1099-r.pdf"),
    await form1099RPdf(
      BECERRA_PENSION,
      {
        payerStreet: "400 Q St",
        payerCityStateZip: "Sacramento, CA 95811",
        recipientName: TAXPAYER_NAME,
        recipientTin: BECERRA_TAXPAYER.ssn,
        recipientStreet: BECERRA_TAXPAYER.address.line1,
        recipientCityStateZip: CITY_STATE_ZIP,
        accountNumber: "PERS-0305",
      },
      BECERRA_TAX_YEAR,
    ),
  );

  await writeFile(
    join(DOCS_DIR, "06-capitol-escrow-1099-s.pdf"),
    await form1099SPdf(
      BECERRA_1099_S,
      {
        filerStreet: "350 L St",
        filerCityStateZip: "Sacramento, CA 95814",
        transferorName: JOINT_NAME,
        transferorTin: BECERRA_TAXPAYER.ssn,
        transferorStreet: BECERRA_TAXPAYER.address.line1,
        transferorCityStateZip: CITY_STATE_ZIP,
        fileNumber: "ESC-2025-0306",
      },
      BECERRA_TAX_YEAR,
    ),
  );

  console.log("Wrote 6 input PDFs to", DOCS_DIR);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
