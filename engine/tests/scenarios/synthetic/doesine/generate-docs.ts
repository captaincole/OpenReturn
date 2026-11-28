/* Renders the two installer invoices into docs/: npx tsx tests/scenarios/synthetic/doesine/generate-docs.ts */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  refuelingPropertyInvoicePdf,
  type InvoiceParties,
  type InvoiceWork,
} from "../../documents/refuelingPropertyInvoice.js";
import { DOESINE, HOME_CHARGER, STUDIO, STUDIO_CHARGER } from "./facts.js";

const docsDir = join(dirname(fileURLToPath(import.meta.url)), "docs");

const INSTALLER = {
  installerName: "Riverside Volt Electric LLC",
  installerStreet: "2210 North Monroe Street",
  installerCityStateZip: "Spokane, WA 99205",
  installerPhone: "(509) 555-0147",
  installerEmail: "billing@riversidevolt.example",
  installerLicense: "WA-EC-TEST-08916",
};

const HOME_PARTIES: InvoiceParties = {
  ...INSTALLER,
  customerName: `${DOESINE.firstName} ${DOESINE.lastName}`,
  customerStreet: DOESINE.street,
  customerCityStateZip: `${DOESINE.city}, ${DOESINE.state} ${DOESINE.zip}`,
};

const STUDIO_PARTIES: InvoiceParties = {
  ...INSTALLER,
  customerName: `${STUDIO.name} (${DOESINE.firstName} ${DOESINE.lastName})`,
  customerStreet: STUDIO.street,
  customerCityStateZip: `${STUDIO.city}, ${STUDIO.state} ${STUDIO.zip}`,
};

/* Made-up prices and a made-up 9.0% tax on the charger and materials. Each invoice adds to the fact's cost: $6,250 and $21,400. */
const SALES_TAX_LABEL = "Sales tax 9.0% (charger and materials)";

const HOME_WORK: InvoiceWork = {
  invoiceNumber: "RVE-2025-0516",
  lines: [
    {
      description: "Sample Charger Co. Level 2 charger, model SC-L2-48",
      detail: "48 A, one charging port, hardwired. Condition: new.",
      amountCents: 79_900,
    },
    {
      description: "Materials, dedicated circuit for this charger only",
      detail: "60 A two-pole breaker, 70 ft of 6 AWG copper in conduit, wall mount.",
      amountCents: 120_100,
    },
    {
      description: "Electrical permit and inspection",
      detail: "City of Spokane permit SPK-TEST-25-0512, final inspection passed.",
      amountCents: 17_000,
    },
    { description: "Installation labor", amountCents: 390_000 },
  ],
  salesTaxLabel: SALES_TAX_LABEL,
  salesTaxCents: 18_000,
  paymentMethod: "Visa ending 0000",
};

const STUDIO_WORK: InvoiceWork = {
  invoiceNumber: "RVE-2025-0318",
  lines: [
    {
      description: "Sample Charger Co. DC fast charger, model SC-DC-60",
      detail: "60 kW, one charging port, pedestal. Condition: new.",
      amountCents: 1_460_000,
    },
    {
      description: "Materials, service and circuit for this charger only",
      detail: "200 A disconnect, 45 ft of 2/0 copper in trenched conduit, concrete pad.",
      amountCents: 240_000,
    },
    {
      description: "Electrical permit and inspection",
      detail: "City of Spokane permit SPK-TEST-22-1205, final inspection passed.",
      amountCents: 42_000,
    },
    { description: "Installation labor", amountCents: 245_000 },
  ],
  salesTaxLabel: SALES_TAX_LABEL,
  salesTaxCents: 153_000,
  paymentMethod: "business check no. 2207",
};

async function main() {
  await mkdir(docsDir, { recursive: true });
  const invoices: Array<[string, Uint8Array]> = [
    [
      "01-invoice-home-charger.pdf",
      await refuelingPropertyInvoicePdf(HOME_CHARGER, HOME_PARTIES, HOME_WORK),
    ],
    [
      "02-invoice-studio-charger.pdf",
      await refuelingPropertyInvoicePdf(STUDIO_CHARGER, STUDIO_PARTIES, STUDIO_WORK),
    ],
  ];
  for (const [name, pdf] of invoices) {
    await writeFile(join(docsDir, name), pdf);
    console.log(`✓ ${name} (${pdf.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
