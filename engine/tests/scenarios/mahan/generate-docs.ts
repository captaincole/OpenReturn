/* Renders Mahan's synthetic input documents into docs/: npx tsx tests/scenarios/mahan/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { careProviderStatementPdf } from "../documents/careProviderStatement.js";
import { form1098Pdf } from "../documents/form1098.js";
import { form1099DivPdf } from "../documents/form1099Div.js";
import { form1099IntPdf } from "../documents/form1099Int.js";
import { formW2Pdf } from "../documents/formW2.js";
import { scheduleK1Form1065Pdf } from "../documents/scheduleK1Form1065.js";
import {
  MAHAN_CARE_PROVIDER_1,
  MAHAN_CARE_PROVIDER_2,
  MAHAN_DIV_SCHWAB,
  MAHAN_INT_GS,
  MAHAN_INT_SCHWAB,
  MAHAN_INT_USBANK,
  MAHAN_K1_NMCS,
  MAHAN_MORTGAGE,
  MAHAN_SPOUSE,
  MAHAN_TAX_YEAR,
  MAHAN_TAXPAYER,
  MAHAN_W2_CITY,
  MAHAN_W2_SCHOOL,
} from "./facts.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = join(HERE, "docs");

const CITY_STATE_ZIP = `${MAHAN_TAXPAYER.address.city}, ${MAHAN_TAXPAYER.address.state} ${MAHAN_TAXPAYER.address.zip}`;
const JOINT_NAME = `${MAHAN_TAXPAYER.firstName} ${MAHAN_TAXPAYER.lastName} & ${MAHAN_SPOUSE.firstName} ${MAHAN_SPOUSE.lastName}`;
const TAXPAYER_NAME = `${MAHAN_TAXPAYER.firstName} ${MAHAN_TAXPAYER.lastName}`;

async function main() {
  await mkdir(DOCS_DIR, { recursive: true });

  await writeFile(
    join(DOCS_DIR, "01-city-of-san-jose-w2.pdf"),
    await formW2Pdf(MAHAN_W2_CITY, { taxYear: MAHAN_TAX_YEAR, employerStateId: "201-0001-1" }),
  );
  await writeFile(
    join(DOCS_DIR, "02-cristo-rey-high-school-w2.pdf"),
    await formW2Pdf(MAHAN_W2_SCHOOL, { taxYear: MAHAN_TAX_YEAR, employerStateId: "202-0002-2" }),
  );

  await writeFile(
    join(DOCS_DIR, "03-goldman-sachs-1099-int.pdf"),
    await form1099IntPdf(
      MAHAN_INT_GS,
      {
        payerStreet: "200 West St",
        payerCityStateZip: "New York, NY 10282",
        recipientName: JOINT_NAME,
        recipientTin: MAHAN_TAXPAYER.ssn,
        recipientStreet: MAHAN_TAXPAYER.address.line1,
        recipientCityStateZip: CITY_STATE_ZIP,
        accountNumber: "GS-0203",
      },
      MAHAN_TAX_YEAR,
    ),
  );
  await writeFile(
    join(DOCS_DIR, "04-us-bank-1099-int.pdf"),
    await form1099IntPdf(
      MAHAN_INT_USBANK,
      {
        payerStreet: "800 Nicollet Mall",
        payerCityStateZip: "Minneapolis, MN 55402",
        recipientName: JOINT_NAME,
        recipientTin: MAHAN_TAXPAYER.ssn,
        recipientStreet: MAHAN_TAXPAYER.address.line1,
        recipientCityStateZip: CITY_STATE_ZIP,
        accountNumber: "USB-0204",
      },
      MAHAN_TAX_YEAR,
    ),
  );
  await writeFile(
    join(DOCS_DIR, "05-charles-schwab-1099-int.pdf"),
    await form1099IntPdf(
      MAHAN_INT_SCHWAB,
      {
        payerStreet: "3000 Schwab Way",
        payerCityStateZip: "Westlake, TX 76262",
        recipientName: JOINT_NAME,
        recipientTin: MAHAN_TAXPAYER.ssn,
        recipientStreet: MAHAN_TAXPAYER.address.line1,
        recipientCityStateZip: CITY_STATE_ZIP,
        accountNumber: "SCH-0205",
      },
      MAHAN_TAX_YEAR,
    ),
  );
  await writeFile(
    join(DOCS_DIR, "06-charles-schwab-1099-div.pdf"),
    await form1099DivPdf(
      MAHAN_DIV_SCHWAB,
      {
        payerStreet: "3000 Schwab Way",
        payerCityStateZip: "Westlake, TX 76262",
        recipientName: JOINT_NAME,
        recipientTin: MAHAN_TAXPAYER.ssn,
        recipientStreet: MAHAN_TAXPAYER.address.line1,
        recipientCityStateZip: CITY_STATE_ZIP,
        accountNumber: "SCH-0205",
      },
      MAHAN_TAX_YEAR,
    ),
  );

  await writeFile(
    join(DOCS_DIR, "07-nmcs-llc-k1-1065.pdf"),
    await scheduleK1Form1065Pdf(
      MAHAN_K1_NMCS,
      {
        partnership: {
          street: "500 Market St",
          cityStateZip: "San Francisco, CA 94105",
        },
        irsCenter: "Ogden, UT",
        partner: {
          name: TAXPAYER_NAME,
          tin: MAHAN_TAXPAYER.ssn,
          street: MAHAN_TAXPAYER.address.line1,
          cityStateZip: CITY_STATE_ZIP,
        },
      },
      MAHAN_TAX_YEAR,
    ),
  );

  await writeFile(
    join(DOCS_DIR, "08-home-mortgage-1098.pdf"),
    await form1098Pdf({
      taxYear: MAHAN_TAX_YEAR,
      lenderName: MAHAN_MORTGAGE.lenderName,
      lenderTin: MAHAN_MORTGAGE.lenderTin,
      lenderStreet: MAHAN_MORTGAGE.lenderStreet,
      lenderCityStateZip: MAHAN_MORTGAGE.lenderCityStateZip,
      borrowerName: JOINT_NAME,
      borrowerTin: MAHAN_TAXPAYER.ssn,
      borrowerStreet: MAHAN_TAXPAYER.address.line1,
      borrowerCityStateZip: CITY_STATE_ZIP,
      accountNumber: "SVHL-0206",
      box1: MAHAN_MORTGAGE.box1,
      box2: MAHAN_MORTGAGE.box2,
      box3: MAHAN_MORTGAGE.box3,
      box7SameAddress: true,
    }),
  );

  const family = {
    payerName: JOINT_NAME,
    payerStreet: MAHAN_TAXPAYER.address.line1,
    payerCityStateZip: CITY_STATE_ZIP,
    statementDate: "January 20, 2026",
    signedBy: "Program Director",
  };
  await writeFile(
    join(DOCS_DIR, "09-san-jose-preschool-care.pdf"),
    await careProviderStatementPdf(
      MAHAN_CARE_PROVIDER_1,
      { ...family, accountNumber: "SJP-201" },
      MAHAN_TAX_YEAR,
    ),
  );
  await writeFile(
    join(DOCS_DIR, "10-valley-youth-art-care.pdf"),
    await careProviderStatementPdf(
      MAHAN_CARE_PROVIDER_2,
      { ...family, accountNumber: "VYA-202" },
      MAHAN_TAX_YEAR,
    ),
  );

  console.log("Wrote 10 input PDFs to", DOCS_DIR);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
