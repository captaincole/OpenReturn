import { PDFDocument, rgb, StandardFonts } from "@cantoo/pdf-lib";

const STAMP = "UNFINISHED DRAFT. NOT FOR FILING.";
const SIZE = 10;
/* From the top edge of the page: the forms print nothing in their half-inch margin. */
const FROM_TOP = 20;

/*
 * Prints the stamp on every page. A blank line on a form looks like "nothing applies", and
 * a copy that is printed or sent on has lost the file name that says the draft is unfinished.
 */
export async function stampUnfinished(pdfBytes: Uint8Array): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(pdfBytes);
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const width = font.widthOfTextAtSize(STAMP, SIZE);
  for (const page of pdf.getPages()) {
    /* The box of Form 8609-A does not start at 0. */
    const box = page.getMediaBox();
    page.drawText(STAMP, {
      x: box.x + (box.width - width) / 2,
      y: box.y + box.height - FROM_TOP,
      size: SIZE,
      font,
      color: rgb(0.75, 0, 0),
    });
  }
  return pdf.save();
}
