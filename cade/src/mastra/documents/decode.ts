import type { Canvas, Image } from "@napi-rs/canvas";
import type { Gray } from "./gray";

/*
 * Turns a JPEG, PNG or WebP into gray pixels. The decoder ends the process it runs in on
 * some damaged files: the one that reads files (readerProcess.ts), never the server.
 */

/* The most pixels a file may have: above any phone's. A small file can claim far more. */
const MOST = 220_000_000;

/* A canvas like a sheet of paper. */
export async function paper(width: number, height: number): Promise<Canvas> {
  const { createCanvas } = await import("@napi-rs/canvas");
  const canvas = createCanvas(Math.max(1, Math.round(width)), Math.max(1, Math.round(height)));
  const context = canvas.getContext("2d");
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

/*
 * A picture of this size on white paper. At its own size too it is drawn anew, which softens
 * it by a hair: every limit of what can be read (picture.ts) was found on such pictures.
 */
export async function grayOf(from: Image | Canvas, across: number, down: number): Promise<Gray> {
  const canvas = await paper(across, down);
  const { width, height } = canvas;
  const context = canvas.getContext("2d");
  context.imageSmoothingQuality = "high";
  context.drawImage(from, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  const out = new Uint8Array(width * height);
  for (let at = 0, to = 0; to < out.length; at += 4, to += 1) {
    out[to] = (77 * data[at] + 150 * data[at + 1] + 29 * data[at + 2]) >> 8;
  }
  return { width, height, data: out };
}

/*
 * A JPEG ends at the marker FFD9 of its own picture. Its segments say how long they are, so a
 * preview inside of one is passed over, and what a phone puts behind the picture (a short
 * film) is not looked at.
 */
function isWholeJpeg(bytes: Buffer): boolean {
  let at = 2;
  while (at >= 0 && at < bytes.length - 1) {
    const marker = bytes[at + 1];
    if (bytes[at] !== 0xff) at = bytes.indexOf(0xff, at);
    else if (marker === 0xd9) return true;
    else if (marker === 0xff) at += 1;
    /* Not a segment: an FF among the pixels, or a mark to start afresh from. */
    else if (marker === 0 || marker === 1 || (marker >= 0xd0 && marker <= 0xd8)) at += 2;
    else if (at < bytes.length - 3) at += 2 + bytes.readUInt16BE(at + 2);
    else return false;
  }
  return false;
}

/* A file cut off in the middle decodes, and the part of the page that is gone only looks empty. */
function isWhole(bytes: Buffer): boolean {
  if (bytes[0] === 0xff) return isWholeJpeg(bytes);
  if (bytes[0] === 0x89) return bytes.lastIndexOf("IEND") > 0;
  return bytes.length >= 12 && bytes.readUInt32LE(4) + 8 <= bytes.length;
}

/*
 * The gray that the decoder fills a JPEG with from where its data ends, when the file was
 * mended after it was cut off. It has one edge of the picture then, and never the one across:
 * a page on the gray of a viewer's window has both.
 */
const MISSING = 128;
function isCut({ width, height, data }: Gray): boolean {
  const last = width * (height - 1);
  function isMissing(count: number, from: number, step: number): boolean {
    for (let at = 0; at < count; at += 1) if (data[from + at * step] !== MISSING) return false;
    return true;
  }
  /* The bottom and the top, the right and the left: its EXIF tag may have turned the photo. */
  return (
    isMissing(width, last, 1) !== isMissing(width, 0, 1) ||
    isMissing(height, width - 1, width) !== isMissing(height, 0, width)
  );
}

/* The picture, turned as its EXIF tag says, its longest side at most `longest` pixels, or nothing when the file is damaged. */
export async function decoded(file: Uint8Array, longest: number): Promise<Gray | undefined> {
  const bytes = Buffer.from(file.buffer, file.byteOffset, file.byteLength);
  if (!isWhole(bytes)) return undefined;
  const image = new (await import("@napi-rs/canvas")).Image();
  let isDamaged = false;
  image.onerror = () => (isDamaged = true);
  image.src = bytes;
  if (isDamaged || !image.width || image.width * image.height > MOST) return undefined;
  await image.decode().catch(() => (isDamaged = true));
  if (isDamaged) return undefined;
  /* Turned by now, and its sides with it. */
  const { width, height } = image;
  const scale = Math.min(1, longest / Math.max(width, height));
  const picture = await grayOf(image, width * scale, height * scale);
  return bytes[0] === 0xff && isCut(picture) ? undefined : picture;
}
