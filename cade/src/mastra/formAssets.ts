/* The blank PDFs, from the sources folder. The desktop app reads them through its kernel instead. */
import type { BlankPdfLoader } from "@openreturn/engine";
import { SOURCES_ROOT } from "@openreturn/sources";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export const loadBlankPdf: BlankPdfLoader = ({ relativeDir, taxYear }) =>
  readFile(resolve(SOURCES_ROOT, String(taxYear), "forms", relativeDir, "blank.pdf"));
