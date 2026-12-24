/*
 * One way to draw every document that has more than one layout. A layout is a
 * function from a fact's value object to a page: two layouts of one type take
 * the same value, so they cannot disagree about it.
 */

import { PDFDocument, StandardFonts, rgb } from "@cantoo/pdf-lib";
import { PAGE_H, PAGE_W, drawText, type Ctx, type DrawnValue } from "./draw.js";

export interface PrintedAddress {
  street: string;
  cityStateZip: string;
  phone?: string;
}

/* What a document prints that its value object does not hold. */
export interface DocumentParties {
  /* The number is here only for a form whose fact holds none. A trust or an estate has a fiduciary. */
  issuer: PrintedAddress & { tin?: string; fiduciary?: string };
  recipient: PrintedAddress & { name: string; tin: string };
  accountNumber?: string;
}

/* For more pages, set ctx.page to ctx.page.doc.addPage([PAGE_W, PAGE_H]). */
export type DrawLayout<Value> = (
  ctx: Ctx,
  value: Value,
  parties: DocumentParties,
  taxYear: number,
) => void;

/* A form without a year prints its revision: "Rev. April 2025" on the face, "Rev. 4-2025" in the footer. */
export type Revision = [face: string, footer: string];
export const APRIL_2025: Revision = ["Rev. April 2025", "Rev. 4-2025"];
/* The IRS revised many forms in April 2025. A 2024 document is on the one before. */
export const revisedIn2025 = (taxYear: number, before: Revision): Revision =>
  taxYear < 2025 ? before : APRIL_2025;

export const TEST_MARK =
  "Made-up document for software tests. Not a real person, business or tax form.";
export const GREY = rgb(0.6, 0.6, 0.6);

/* The dates are fixed, so one value gives the same bytes each time. */
export async function drawDocument<Value>(
  layout: DrawLayout<Value>,
  value: Value,
  parties: DocumentParties,
  taxYear: number,
): Promise<{ pdf: Uint8Array; drawn: DrawnValue[] }> {
  const doc = await PDFDocument.create({ updateMetadata: false });
  const issued = new Date(Date.UTC(taxYear + 1, 0, 31));
  doc.setCreationDate(issued);
  doc.setModificationDate(issued);
  doc.setSubject(TEST_MARK);
  const drawn: DrawnValue[] = [];
  const ctx: Ctx = {
    page: doc.addPage([PAGE_W, PAGE_H]),
    reg: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
    drawn,
  };
  layout(ctx, value, parties, taxYear);
  for (const page of doc.getPages()) {
    drawText({ ...ctx, page }, TEST_MARK, 36, PAGE_H - 14, { size: 5, color: GREY });
  }
  return { pdf: await doc.save(), drawn };
}
