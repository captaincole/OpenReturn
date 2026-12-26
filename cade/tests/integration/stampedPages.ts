import { decodePDFRawStream, PDFDocument, PDFRawStream } from "@cantoo/pdf-lib";

/* pdf-lib draws a text as the hex of its bytes. */
const STAMP = Buffer.from("UNFINISHED DRAFT. NOT FOR FILING.").toString("hex").toUpperCase();

/* Whether each page draws the stamp of an unfinished return. The desktop's test asks too. */
export async function stampedPages(pdfBytes: Uint8Array): Promise<boolean[]> {
  const pdf = await PDFDocument.load(pdfBytes);
  return pdf.getPages().map((page) => {
    const contents = page.node.normalizedEntries().Contents?.asArray() ?? [];
    return contents.some((ref) => {
      const stream = pdf.context.lookup(ref);
      if (!(stream instanceof PDFRawStream)) return false;
      return Buffer.from(decodePDFRawStream(stream).decode()).includes(STAMP);
    });
  });
}
