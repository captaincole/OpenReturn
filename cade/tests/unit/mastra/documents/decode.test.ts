import { createCanvas } from "@napi-rs/canvas";
import { describe, expect, it } from "vitest";
import { decoded } from "../../../../src/mastra/documents/decode";

/* From a file's bytes to gray pixels: what decodes, and what is damaged. */

/* A black square in the middle of a page that is white, or not there at all. */
function drawn(paper = true) {
  const canvas = createCanvas(80, 40);
  const context = canvas.getContext("2d");
  context.fillStyle = "white";
  if (paper) context.fillRect(0, 0, 80, 40);
  context.fillStyle = "black";
  context.fillRect(20, 10, 40, 20);
  return canvas;
}
/* A photo of a dark table, with no two pixels alike in a row. */
function noisy(): Buffer {
  const canvas = createCanvas(320, 480);
  const context = canvas.getContext("2d");
  for (let at = 0; at < 320 * 480; at += 1) {
    context.fillStyle = `rgb(0 0 ${(at * 7919) % 97})`;
    context.fillRect(at % 320, Math.floor(at / 320), 1, 1);
  }
  return canvas.toBuffer("image/jpeg", 95);
}
const [jpeg, png, webp] = [
  drawn().toBuffer("image/jpeg", 95),
  drawn().toBuffer("image/png"),
  drawn().toBuffer("image/webp", 95),
];
const cut = (file: Buffer) => file.subarray(0, file.length - 12);
/* The picture `inside` as the preview in a JPEG's first segment, where cameras keep one. */
function withPreview(file: Buffer, inside: Buffer): Buffer {
  const head = Buffer.from([0xff, 0xe1, 0, 0]);
  head.writeUInt16BE(inside.length + 2, 2);
  return Buffer.concat([file.subarray(0, 2), head, inside, file.subarray(2)]);
}
/* A JPEG cut off in the middle and given an end, as a program that mends files does. */
const mended = (file: Buffer) =>
  Buffer.concat([file.subarray(0, file.length >> 1), Buffer.from([0xff, 0xd9])]);

describe("decoded", () => {
  it.each([
    ["JPEG", jpeg],
    ["PNG", png],
    ["WebP", webp],
    ["PNG with nothing behind the ink", drawn(false).toBuffer("image/png")],
    ["JPEG with a preview inside", withPreview(jpeg, jpeg)],
    /* The start of another picture, never ended: a phone puts a short film there. */
    ["JPEG with something behind it", Buffer.concat([jpeg, jpeg.subarray(0, 300)])],
  ])("gives the pixels of a %s", async (_, file) => {
    const { width, height, data } = (await decoded(file, 4500))!;
    expect([width, height, data.length]).toEqual([80, 40, 3200]);
    expect(data[80 * 2 + 2]).toBeGreaterThan(250);
    expect(data[80 * 20 + 40]).toBeLessThan(5);
  });

  it("makes a picture smaller when it has more pixels than are of use", async () => {
    expect(await decoded(png, 40)).toMatchObject({ width: 40, height: 20 });
  });

  it.each([
    ["a JPEG that was cut off", cut(jpeg)],
    ["a JPEG that was cut off behind its preview", cut(withPreview(jpeg, jpeg))],
    ["a PNG that was cut off", cut(png)],
    ["a WebP that was cut off", cut(webp)],
    ["a JPEG that was cut off and mended", mended(noisy())],
  ])("gives nothing for %s", async (_, file) => {
    expect(await decoded(file, 4500)).toBeUndefined();
  });
});
