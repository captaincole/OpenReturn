/* The publisher's own PDF of a document, as a URL the page can show. */
import { useCallback, useState } from "react";
import type { CorpusLibrary, DesktopKernel, LibraryDocument } from "../../kernel/types";

export function useSourcePdf(
  kernel: DesktopKernel,
  library: CorpusLibrary,
  onError: (message: string) => void,
) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  const releasePdf = useCallback(
    () =>
      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      }),
    [],
  );

  async function showPdf(document: LibraryDocument) {
    try {
      const payload = await kernel.corpus.getSource(document.docId, library);
      if (payload.format === "pdf") {
        if (pdfUrl) URL.revokeObjectURL(pdfUrl);
        const blob = new Blob([payload.bytes.slice().buffer], { type: "application/pdf" });
        setPdfUrl(URL.createObjectURL(blob));
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  }

  return { pdfUrl, showPdf, hidePdf: () => setPdfUrl(null), releasePdf };
}
