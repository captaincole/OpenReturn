/* The documents of one library file, and the error the library's screens show. */
import { useEffect, useState } from "react";
import type { CorpusLibrary, DesktopKernel, LibraryDocument } from "../../kernel/types";

export function useLibraryDocuments(kernel: DesktopKernel, library: CorpusLibrary) {
  const [docs, setDocs] = useState<LibraryDocument[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    void kernel.corpus
      .listDocuments(library)
      .then((list) => {
        if (active) setDocs(list);
      })
      .catch((err) => {
        if (!active) return;
        setDocs([]);
        setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      active = false;
    };
  }, [kernel, library]);

  return { docs, error, setError };
}
