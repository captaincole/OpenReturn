/* Renders the two seller reports into docs/: npx tsx tests/scenarios/synthetic/merana/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  cleanVehicleSellerReportPdf,
  type SellerReportParties,
} from "../../documents/cleanVehicleSellerReport.js";
import { MERANA, MERANA_NEW_VEHICLE, MERANA_USED_VEHICLE } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const buyer = {
  buyerName: `${MERANA.firstName} ${MERANA.lastName}`,
  buyerTin: MERANA.ssn,
  buyerStreet: MERANA.street,
  buyerCityStateZip: `${MERANA.city}, ${MERANA.state} ${MERANA.zip}`,
};

const NEW_DEALER: SellerReportParties = {
  ...buyer,
  dealerName: "Sunset Road Electric Motors LLC",
  dealerTin: "00-0089361",
  dealerStreet: "1250 W Sunset Road",
  dealerCityStateZip: "Henderson, NV 89014",
  confirmationNumber: "ECO-TEST-0000000005",
};

const USED_DEALER: SellerReportParties = {
  ...buyer,
  dealerName: "Lake Mead Certified Auto Inc",
  dealerTin: "00-0089362",
  dealerStreet: "880 E Lake Mead Parkway",
  dealerCityStateZip: "Henderson, NV 89015",
  confirmationNumber: "ECO-TEST-0000000006",
};

async function main() {
  await mkdir(docsDir, { recursive: true });
  const reports: Array<[string, Uint8Array]> = [
    [
      "01-seller-report-new-vehicle.pdf",
      await cleanVehicleSellerReportPdf(MERANA_NEW_VEHICLE, NEW_DEALER),
    ],
    [
      "02-seller-report-previously-owned-vehicle.pdf",
      await cleanVehicleSellerReportPdf(MERANA_USED_VEHICLE, USED_DEALER),
    ],
  ];
  for (const [name, pdf] of reports) {
    await writeFile(join(docsDir, name), pdf);
    console.log(`✓ ${name} (${pdf.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
