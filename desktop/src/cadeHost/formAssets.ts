/*
 * Replaces cade/src/mastra/formAssets.ts in the desktop bundle: blank PDFs
 * come from the kernel's sources folder.
 */
import type { BlankPdfLoader } from "@openreturn/engine";
import { hostKernel } from "./host";

export const loadBlankPdf: BlankPdfLoader = ({ relativeDir, taxYear }) =>
  hostKernel().blobs.loadBlankPdf(taxYear, relativeDir);
