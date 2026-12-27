import { useEffect, useState } from "react";

/** A URL the page can show a PDF with. It is released when the PDF changes or the screen closes. */
export function useObjectUrl(pdf: Uint8Array | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!pdf) return;
    const blob = new Blob([pdf.slice().buffer], { type: "application/pdf" });
    const created = URL.createObjectURL(blob);
    setUrl(created);
    return () => {
      URL.revokeObjectURL(created);
      setUrl(null);
    };
  }, [pdf]);
  return url;
}
