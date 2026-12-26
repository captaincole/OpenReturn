/* The documents of one library file, and the error the library's screens show. */
import { useEffect, useState } from "react";
import type { CorpusLibrary, DesktopKernel, LibraryDocument } from "../../kernel/types";

export function useLibraryDocuments(kernel: DesktopKernel, library: CorpusLibrary) {
  const [docs, setDocs] = useState<LibraryDocument[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    void kernel.corpus
      .listDocuments(library)
      .then((list) => {
        setDocs(list);
      })
      .catch((err) => {
        setDocs([]);
        setError(err instanceof Error ? err.message : String(err));
      });
  }, [kernel, library]);

  return { docs, error, setError };
}
