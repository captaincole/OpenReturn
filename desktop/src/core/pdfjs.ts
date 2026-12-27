/*
 * The one place that loads pdf.js. pdf.js parses a file in a worker of its own and
 * refuses to open any PDF until it knows where that worker's file is.
 */
async function loadPdfjs(): Promise<typeof import("pdfjs-dist")> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  }
  return pdfjs;
}

/** Opens a PDF, with the decoders that a scanned page needs (pdfjsFiles.ts serves them). */
export async function openPdfDocument(bytes: Uint8Array) {
  const pdfjs = await loadPdfjs();
  const wasmUrl = new URL("/pdfjs/", window.location.href).href;
  return pdfjs.getDocument({ data: bytes.slice(), wasmUrl, useWasm: false }).promise;
}
