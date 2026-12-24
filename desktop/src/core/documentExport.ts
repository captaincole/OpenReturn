/*
 * Saves a stored document where the person chooses. Cade names a form "Form 1040 — 2025",
 * with no extension, so the extension comes from the stored file.
 */
import type { DesktopKernel } from "../kernel/types";

const LINK_START = "/documents/";

/** The document id of a link that Cade gives to a form he made; null for any other link. */
export const linkedDocumentId = (href: string | undefined): string | null =>
  href?.startsWith(LINK_START) ? href.slice(LINK_START.length) : null;

export function exportName(filename: string, storagePath: string): string {
  const extension = storagePath.slice(storagePath.lastIndexOf("."));
  return filename.toLowerCase().endsWith(extension) ? filename : `${filename}${extension}`;
}

export async function saveDocumentAs(kernel: DesktopKernel, documentId: string): Promise<void> {
  const [row] = await kernel.db.query(
    `SELECT filename, storage_path FROM user_documents WHERE id = ?`,
    [documentId],
  );
  if (!row || !kernel.blobs.saveExportPdf) return;
  const storagePath = String(row.storage_path);
  const bytes = await kernel.blobs.readBlob(storagePath);
  await kernel.blobs.saveExportPdf(exportName(String(row.filename), storagePath), bytes);
}
