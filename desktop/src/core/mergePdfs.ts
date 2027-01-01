import { PDFDocument } from "@cantoo/pdf-lib";

/** One PDF with the pages of each file, in their order. The same files give the same bytes. */
export async function mergePdfs(files: Uint8Array[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create({ updateMetadata: false });
  for (const file of files) {
    const source = await PDFDocument.load(file, { updateMetadata: false });
    for (const page of await merged.copyPages(source, source.getPageIndices()))
      merged.addPage(page);
  }
  /* No pause between objects: a covered window has slow timers. */
  return merged.save({ objectsPerTick: Infinity });
}
