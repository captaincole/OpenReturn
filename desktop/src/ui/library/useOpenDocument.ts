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

/* The passages of one section. */
function useBlocks(
  kernel: DesktopKernel,
  library: CorpusLibrary,
  selectedDoc: LibraryDocument | null,
  selectedSectionId: string | null,
) {
  const [blocks, setBlocks] = useState<LibraryBlock[]>([]);
  useEffect(() => {
    if (!selectedDoc) {
      setBlocks([]);
      return;
    }
    let active = true;
    void kernel.corpus
      .getBlocks(selectedDoc.docId, selectedSectionId, library, 120)
      .catch((): LibraryBlock[] => [])
      .then((passages) => {
        if (active) setBlocks(passages);
      });
    return () => {
      active = false;
    };
  }, [kernel, library, selectedDoc, selectedSectionId]);
  return blocks;
}

export function useOpenDocument(
  kernel: DesktopKernel,
  library: CorpusLibrary,
  onError: (message: string) => void,
) {
  const [selectedDoc, setSelectedDoc] = useState<LibraryDocument | null>(null);
  const [sections, setSections] = useState<LibrarySection[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const blocks = useBlocks(kernel, library, selectedDoc, selectedSectionId);
  const openDocId = selectedDoc?.docId ?? null;
  const { pdfUrl, showPdf, hidePdf } = useSourcePdf(kernel, library, openDocId, onError);

  const close = useCallback(() => {
    setSelectedDoc(null);
    setSections([]);
    hidePdf();
  }, [hidePdf]);

  useEffect(() => close(), [kernel, library, close]);

  useEffect(() => {
    if (!selectedDoc) return;
    setSelectedSectionId(null);
    hidePdf();
    let active = true;
    void kernel.corpus
      .getSections(selectedDoc.docId, library, 400)
      .catch((): LibrarySection[] => [])
      .then((secList) => {
        if (!active) return;
        setSections(secList);
        setSelectedSectionId(secList[0]?.sectionId ?? null);
      });
    return () => {
      active = false;
    };
  }, [kernel, library, selectedDoc, hidePdf]);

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
