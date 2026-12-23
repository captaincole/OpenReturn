import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import type { Gray } from "./gray";

/*
 * Turns a JPEG, PNG or WebP into gray pixels, in a process of its own. The decoder ends
 * the process it runs in on some damaged files, and that must not be the server; a
 * photo of a hundred million pixels takes 400 MB for a moment, and this way gives it back.
 */

/* The most pixels a file may have: above any phone's. A small file can claim far more. */
const MOST = 220_000_000;

/*
 * What the other process runs: the file on its input, and on its output the width and
 * height, four bytes each, and a byte for each pixel. It turns a photo as its EXIF tag
 * says. As text, because a built server has no file of its own to start.
 */
const PROGRAM = `
const [canvas, longest, most] = process.argv.slice(1);
const { createCanvas, Image } = require(canvas);
const parts = [];
process.stdin.on("data", (part) => parts.push(part)).on("end", async () => {
  const image = new Image();
  image.onerror = () => process.exit(1);
  image.src = Buffer.concat(parts);
  if (!image.width || image.width * image.height > most) process.exit(1);
  await image.decode();
  const scale = Math.min(1, longest / Math.max(image.width, image.height));
  const [width, height] = [image.width, image.height].map((side) => Math.max(1, Math.round(side * scale)));
  const context = createCanvas(width, height).getContext("2d");
  context.fillStyle = "white";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  const out = Buffer.alloc(8 + width * height);
  out.writeUInt32LE(width, 0);
  out.writeUInt32LE(height, 4);
  for (let from = 0, to = 8; to < out.length; from += 4, to += 1) {
    out[to] = (77 * data[from] + 150 * data[from + 1] + 29 * data[from + 2]) >> 8;
  }
  process.stdout.write(out);
});`;

/*
 * A JPEG ends at the marker FFD9 of its own picture. Its segments say how long they are, so a
 * preview inside of one is passed over, and what a phone puts behind the picture (a short
 * film) is not looked at.
 */
function isWholeJpeg(bytes: Buffer): boolean {
  let at = 2;
  while (at >= 0 && at < bytes.length - 3) {
    const marker = bytes[at + 1];
    if (bytes[at] !== 0xff) at = bytes.indexOf(0xff, at);
    else if (marker === 0xd9) return true;
    else if (marker === 0xff) at += 1;
    /* Not a segment: an FF among the pixels, or a mark to start afresh from. */
    else if (marker === 0 || marker === 1 || (marker >= 0xd0 && marker <= 0xd8)) at += 2;
    else at += 2 + bytes.readUInt16BE(at + 2);
  }
  return at === bytes.length - 2 && bytes.readUInt16BE(at) === 0xffd9;
}

/* A file cut off in the middle decodes, and the part of the page that is gone only looks empty. */
function isWhole(bytes: Buffer): boolean {
  if (bytes[0] === 0xff) return isWholeJpeg(bytes);
  if (bytes[0] === 0x89) return bytes.lastIndexOf("IEND") > 0;
  return bytes.length >= 12 && bytes.readUInt32LE(4) + 8 <= bytes.length;
}

/* The picture, its longest side at most `longest` pixels, or nothing when the file is damaged. */
export async function decoded(file: Uint8Array, longest: number): Promise<Gray | undefined> {
  const bytes = Buffer.from(file.buffer, file.byteOffset, file.byteLength);
  if (!isWhole(bytes)) return undefined;
  const canvas = createRequire(import.meta.url).resolve("@napi-rs/canvas");
  const child = spawn(process.execPath, ["-e", PROGRAM, canvas, `${longest}`, `${MOST}`], {
    stdio: ["pipe", "pipe", "ignore"],
    /* What the server's own Node is told to load or listen on is not for this one. */
    env: { ...process.env, NODE_OPTIONS: "" },
    timeout: 60_000,
    windowsHide: true,
  });
  const parts: Buffer[] = [];
  child.stdout.on("data", (part: Buffer) => parts.push(part));
  /* It may end before it has read the file: its exit code says so. */
  child.stdin.on("error", () => {});
  child.stdin.end(bytes);
  const code = await new Promise((done) => child.on("error", done).on("close", done));
  const out = Buffer.concat(parts);
  if (code !== 0 || out.length < 9) return undefined;
  const [width, height] = [out.readUInt32LE(0), out.readUInt32LE(4)];
  return out.length === 8 + width * height ? { width, height, data: out.subarray(8) } : undefined;
}
