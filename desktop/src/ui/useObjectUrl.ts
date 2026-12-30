import { useEffect, useState } from "react";

const PDF = "application/pdf";

/** A URL the page can show a file with. It is released when the file changes or the screen closes. */
export function useObjectUrl(file: Uint8Array | Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return;
    const blob = file instanceof Blob ? file : new Blob([file.slice().buffer], { type: PDF });
    const created = URL.createObjectURL(blob);
    setUrl(created);
    return () => {
      URL.revokeObjectURL(created);
      setUrl(null);
    };
  }, [file]);
  return url;
}
