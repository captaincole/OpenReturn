/* form-engine CLI: blank PDFs and tax tables → the engine's checked-in assets. */

import { runCli } from "../lib/cli";
import { cutBlankCommand } from "./cutBlank";
import { extractWidgetsCommand } from "./extractWidgets";
import { formStatusCommand } from "./formStatus";
import { generateTypesCommand } from "./generateTypes";
import { ingestCa2EZTaxTableCommand } from "./ingestCa2EZTaxTable";
import { ingestCaEitcTableCommand } from "./ingestCaEitcTable";
import { ingestCaTaxTableCommand } from "./ingestCaTaxTable";
import { ingestExchangeRatesCommand } from "./ingestExchangeRates";
import { ingestFederalTaxTableCommand } from "./ingestFederalTaxTable";
import { seedLabelsCommand } from "./seedLabels";
import { writeCatalogCommand } from "./writeCatalog";

// runCli catches subcommand errors and exits itself — safe to not await.
void runCli({
  name: "form-engine",
  bin: "npm run form-engine --",
  description:
    "Form-engine asset pipeline: blank PDFs and tax tables → catalogs, field types, tax-table JSON.",
  commands: [
    extractWidgetsCommand,
    seedLabelsCommand,
    writeCatalogCommand,
    formStatusCommand,
    cutBlankCommand,
    generateTypesCommand,
    ingestFederalTaxTableCommand,
    ingestCaTaxTableCommand,
    ingestCaEitcTableCommand,
    ingestCa2EZTaxTableCommand,
    ingestExchangeRatesCommand,
  ],
});
