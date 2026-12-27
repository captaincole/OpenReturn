/* The browser decodes and draws the pages inside the worker. */
import { spend } from "./spend";

export type Canvas = OffscreenCanvas;
export type Image = ImageBitmap;

export async function canvasOf(width: number, height: number): Promise<OffscreenCanvas> {
  const canvas = new OffscreenCanvas(width, height);
  /* Its pixels are read back, so they are better off in memory than on a graphics card. */
  canvas.getContext("2d", { willReadFrequently: true });
  return canvas;
}

/*
 * JPEG's first frame gives the size. Step over whole segments, including the phone's
 * EXIF segment, which can contain a smaller copy of the picture with a frame of its own.
 */
function jpegPixels(view: DataView): number {
  let at = 2;
  while (at < view.byteLength) {
    if (view.getUint8(at++) !== 0xff) return 0;
    while (view.getUint8(at) === 0xff) at += 1;
    const marker = view.getUint8(at++);
    if (marker === 0xd9 || marker === 0xda) return 0;
    if (marker === 1 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = view.getUint16(at);
    if (length < 2 || at + length > view.byteLength) return 0;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return length < 8 ? 0 : view.getUint16(at + 3) * view.getUint16(at + 5);
    at += length;
  }
  return 0;
}

/* WebP has three headers. The extended and lossless ones count from zero. */
function webpPixels(view: DataView, kind: string): number {
  if (kind === "VP8X") {
    const side = (at: number) => 1 + view.getUint16(at, true) + view.getUint8(at + 2) * 65536;
    return side(24) * side(27);
  }
  if (kind === "VP8L" && view.getUint8(20) === 0x2f) {
    const sides = view.getUint32(21, true);
    return (1 + (sides & 0x3fff)) * (1 + ((sides >>> 14) & 0x3fff));
  }
  if (kind === "VP8 " && (view.getUint32(22) & 0xffffff) === 0x9d012a)
    return (view.getUint16(26, true) & 0x3fff) * (view.getUint16(28, true) & 0x3fff);
  return 0;
}

/* A bitmap already holds all the pixels. Read the size before asking the browser for one. */
function pixelsOf(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  if (view.getUint16(0) === 0xffd8) return jpegPixels(view);
  if (tag(0) === "\x89PNG" && tag(4) === "\r\n\x1a\n" && tag(12) === "IHDR")
    return view.getUint32(16) * view.getUint32(20);
  if (tag(0) === "RIFF" && tag(8) === "WEBP") return webpPixels(view, tag(12));
  return 0;
}

export async function imageIn(bytes: Uint8Array, most: number): Promise<ImageBitmap | undefined> {
  try {
    const pixels = pixelsOf(bytes);
    if (!pixels || pixels > most) return undefined;
    const image = await createImageBitmap(new Blob([bytes as Uint8Array<ArrayBuffer>]), {
      imageOrientation: "from-image",
    });
    if (image.width && image.height && image.width * image.height <= most) return image;
    image.close();
    return undefined;
  } catch {
    return undefined;
  }
}

/*
 * A busy drawing has some hundred thousand parts. A file of a few kilobytes can name a hundred
 * million, and they would fill the window's memory before the first is drawn.
 */
export const PARTS = 1_000_000;

/*
 * The most pixels that a page may be drawn on at once: 30 letter pages at 300 dots an inch, a
 * gigabyte. A page asks for one canvas for each group in a group, and can ask for thousands.
 */
const PIXELS = 250_000_000;
let held = 0;
function hold(pixels: number) {
  held += pixels;
  if (held <= PIXELS) return;
  spend();
  throw new RangeError("too many canvases for a page");
}

/* What pdf.js draws on. Its own makes elements of a document, and a worker has none. */
class CanvasFactory {
  create(width: number, height: number) {
    hold(width * height);
    const canvas = new OffscreenCanvas(width, height);
    return { canvas, context: canvas.getContext("2d", { willReadFrequently: true }) };
  }
  reset({ canvas }: { canvas: OffscreenCanvas }, width: number, height: number) {
    hold(width * height - canvas.width * canvas.height);
    /* Each assignment resizes it. Shrink one side before growing the other. */
    Object.assign(canvas, width > canvas.width ? { height, width } : { width, height });
  }
  destroy(drawn: { canvas: OffscreenCanvas | null; context: unknown }) {
    const { canvas } = drawn;
    if (canvas) {
      held -= canvas.width * canvas.height;
      Object.assign(canvas, { width: 0, height: 0 });
    }
    Object.assign(drawn, { canvas: null, context: null });
  }
}

/* As pdf.js does in Node: filters are SVG in a document, and pages are drawn without them. */
class FilterFactory {
  addFilter = () => "none";
  addHCMFilter = () => "none";
  addAlphaFilter = () => "none";
  addLuminosityFilter = () => "none";
  addHighlightHCMFilter = () => "none";
  destroy = () => {};
}

/* The rest is what pdf.js takes for itself in Node, so that a page looks the same here. */
export const drawing = async () => ({
  CanvasFactory,
  FilterFactory,
  disableFontFace: true,
  isOffscreenCanvasSupported: false,
  isImageDecoderSupported: false,
});
