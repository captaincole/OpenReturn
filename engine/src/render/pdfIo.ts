/*
 * Opens and saves a PDF with no pause. pdf-lib stops for a timer after each 50 objects, so
 * that a web page can redraw. In a covered window macOS slows every timer, and those pauses
 * made one form take a minute.
 */
import { ParseSpeeds, PDFDocument } from "@cantoo/pdf-lib";

export const openPdf = (bytes: Uint8Array): Promise<PDFDocument> =>
  PDFDocument.load(bytes, { parseSpeed: ParseSpeeds.Fastest });

export const savePdf = async (pdf: PDFDocument): Promise<Buffer> =>
  Buffer.from(await pdf.save({ objectsPerTick: Infinity }));
