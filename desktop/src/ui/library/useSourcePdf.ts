/* The publisher's own PDF of a document, as a URL the page can show. */
import { useCallback, useState } from "react";
import type { CorpusLibrary, DesktopKernel, LibraryDocument } from "../../kernel/types";
import { useObjectUrl } from "../useObjectUrl";
import { useShown } from "../useShown";

export function useSourcePdf(
  kernel: DesktopKernel,
  library: CorpusLibrary,
  openDocId: string | null,
  onError: (message: string) => void,
) {
  const [pdf, setPdf] = useState<Uint8Array | null>(null);
  const isOpen = useShown(openDocId);
  const hidePdf = useCallback(() => setPdf(null), []);

  async function showPdf(document: LibraryDocument) {
    try {
      const payload = await kernel.corpus.getSource(document.docId, library);
      if (payload.format === "pdf" && isOpen(document.docId)) setPdf(payload.bytes);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  }

  return { pdfUrl: useObjectUrl(pdf), showPdf, hidePdf };
}
