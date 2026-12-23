/*
 * The one place that loads pdf.js. pdf.js parses a file in a worker of its own and
 * refuses to open any PDF until it knows where that worker's file is.
 */
export async function loadPdfjs(): Promise<typeof import("pdfjs-dist")> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  }
  return pdfjs;
}

type PdfPage = Awaited<
  ReturnType<Awaited<ReturnType<typeof import("pdfjs-dist").getDocument>["promise"]>["getPage"]>
>;

/**
 * The text items of one page, as strings. pdf.js's own `getTextContent` reads its stream
 * with `for await`, which the Mac's web view does not support for a stream, so this
 * reads the same stream with a reader.
 */
export async function pageTextItems(page: PdfPage): Promise<string[]> {
  const reader = page.streamTextContent().getReader();
  const items: string[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return items;
    for (const item of value.items) {
      if ("str" in item) items.push(item.str);
    }
  }
}
