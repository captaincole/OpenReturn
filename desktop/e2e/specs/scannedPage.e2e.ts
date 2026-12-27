/*
 * A scanned page in the real window. pdf.js decodes a fax picture with a file of its own, and
 * draws the page blank, with no error, when it does not find it. A model then reads nothing.
 */
import { browser, expect } from "@wdio/globals";
import { openApp } from "../support/app.ts";

const SIZE = 64;
const STREAM_END = "\nendstream";

/*
 * A fax picture (CCITT Group 4) whose left half is black. The first row gives its two runs, a
 * white run of 0 and a black run of 32; each row after it is "the same as the row above".
 */
function faxPicture(): Uint8Array {
  const firstRow = "001" + "00110101" + "000001101010" + "1";
  const end = "000000000001".repeat(2);
  const bits = firstRow + "111".repeat(SIZE - 1) + end;
  const padded = bits.padEnd(Math.ceil(bits.length / 8) * 8, "0");
  return Uint8Array.from({ length: padded.length / 8 }, (_, index) =>
    Number.parseInt(padded.slice(index * 8, index * 8 + 8), 2),
  );
}

/* A PDF of one page that holds only that picture, as a scanner makes it. */
function scannedPdf(): string {
  const picture = Buffer.from(faxPicture());
  const draw = `q ${SIZE} 0 0 ${SIZE} 0 0 cm /Scan Do Q`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${SIZE} ${SIZE}] /Contents 4 0 R /Resources << /XObject << /Scan 5 0 R >> >> >>`,
    `<< /Length ${draw.length} >>\nstream\n${draw}${STREAM_END}`,
    `<< /Type /XObject /Subtype /Image /Width ${SIZE} /Height ${SIZE} /ColorSpace /DeviceGray /BitsPerComponent 1 /Filter /CCITTFaxDecode /DecodeParms << /K -1 /Columns ${SIZE} /Rows ${SIZE} >> /Length ${picture.length} >>\nstream\n${picture.toString("latin1")}${STREAM_END}`,
  ];
  let pdf = "%PDF-1.4\n";
  const places = objects.map((object, index) => {
    const place = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return String(place).padStart(10, "0");
  });
  const table = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += places.map((place) => `${place} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF`;
  return Buffer.from(pdf, "latin1").toString("base64");
}

/* The brightness of a dot in each half of the page, as the model would get it. */
const drawnHalves = (base64: string) =>
  browser.executeAsync((file: string, done: (value: unknown) => void) => {
    void (async () => {
      const modulePath = "/src/core/pdfRasterizer.ts";
      const { renderPdfPages } = await import(modulePath);
      const bytes = Uint8Array.from(atob(file), (char) => char.charCodeAt(0));
      const [page] = await renderPdfPages(bytes, [1], 1);
      const picture = new Image();
      picture.src = `data:image/png;base64,${page.pngBase64}`;
      await picture.decode();
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [page.width, page.height];
      const context = canvas.getContext("2d")!;
      context.drawImage(picture, 0, 0);
      const dot = (across: number) =>
        context.getImageData(across * page.width, page.height / 2, 1, 1).data[0];
      done([dot(0.25), dot(0.75)]);
    })().catch((err: unknown) => done(String(err)));
  }, base64);

describe("a scanned page", () => {
  before(openApp);

  it("is drawn with its content, not blank", async () => {
    expect(await drawnHalves(scannedPdf())).toEqual([0, 255]);
  });
});
