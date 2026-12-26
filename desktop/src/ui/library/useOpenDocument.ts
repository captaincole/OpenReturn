/* The document a person reads: its sections, the passages of the open one, and its PDF. */
import { useCallback, useEffect, useState } from "react";
import type {
  CorpusLibrary,
  DesktopKernel,
  LibraryBlock,
  LibraryDocument,
  LibrarySection,
} from "../../kernel/types";
import { useSourcePdf } from "./useSourcePdf";

export type OpenDocument = ReturnType<typeof useOpenDocument>;

export function useOpenDocument(
  kernel: DesktopKernel,
  library: CorpusLibrary,
  onError: (message: string) => void,
) {
  const [selectedDoc, setSelectedDoc] = useState<LibraryDocument | null>(null);
  const [sections, setSections] = useState<LibrarySection[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [blocks, setBlocks] = useState<LibraryBlock[]>([]);
  const { pdfUrl, showPdf, hidePdf, releasePdf } = useSourcePdf(kernel, library, onError);

  const close = useCallback(() => {
    setSelectedDoc(null);
    setSections([]);
    setBlocks([]);
    releasePdf();
  }, [releasePdf]);

  useEffect(() => close(), [kernel, library, close]);

  useEffect(() => {
    if (!selectedDoc) return;
    setSelectedSectionId(null);
    releasePdf();
    void kernel.corpus
      .getSections(selectedDoc.docId, library, 400)
      .then((secList) => {
        setSections(secList);
        setSelectedSectionId(secList[0]?.sectionId ?? null);
      })
      .catch(() => setSections([]));
  }, [kernel, library, selectedDoc, releasePdf]);

  useEffect(() => {
    if (!selectedDoc) return;
    void kernel.corpus
      .getBlocks(selectedDoc.docId, selectedSectionId, library, 120)
      .then(setBlocks)
      .catch(() => setBlocks([]));
  }, [kernel, library, selectedDoc, selectedSectionId]);

  return {
    selectedDoc,
    open: setSelectedDoc,
    close,
    sections,
    selectedSectionId,
    setSelectedSectionId,
    blocks,
    pdfUrl,
    showPdf,
    hidePdf,
  };
}
