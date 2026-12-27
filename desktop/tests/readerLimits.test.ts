/*
 * The reader's limits, with picture headers and counts only. No browser decoder, PDF parser,
 * OCR engine or real canvases are needed here.
 */
import { getDocumentProxy } from "unpdf";
import { afterEach, expect, it, vi } from "vitest";
import { start } from "../../cade/src/mastra/documents/apart";
import { drawing, imageIn, PARTS } from "../../cade/src/mastra/documents/canvas";
import { readPdf } from "../../cade/src/mastra/documents/pdf";
import { openPdf, type Pdf, type PdfPage } from "../../cade/src/mastra/documents/pdfFile";
import { lookAt } from "../../cade/src/mastra/documents/pdfLook";
import { CHAT_LIMITS } from "../../cade/src/mastra/documents/read";

vi.mock("unpdf", () => ({ getDocumentProxy: vi.fn() }));
vi.mock("unpdf/pdfjs", () => ({ OPS: {} }));
vi.mock("../../cade/src/mastra/documents/ocrEngine", () => ({ newEngine: vi.fn() }));

afterEach(() => {
  vi.unstubAllGlobals();
});

const tag = (text: string) => Array.from(text, (letter) => letter.charCodeAt(0));
const png = [...tag("\x89PNG\r\n\x1a\n"), 0, 0, 0, 13, ...tag("IHDR"), 0, 0, 0, 3, 0, 0, 0, 2];
const frame = (marker: number, width: number, height: number) => [
  0xff,
  marker,
  0,
  11,
  8,
  0,
  height,
  0,
  width,
  1,
  1,
  0x11,
  0,
];
const preview = frame(0xc0, 1, 1);
const webp = (kind: string, data: number[]) => [
  ...tag("RIFF"),
  12 + data.length,
  0,
  0,
  0,
  ...tag("WEBP" + kind),
  data.length,
  0,
  0,
  0,
  ...data,
];

it.each([
  ["PNG", png],
  ["JPEG", [0xff, 0xd8, ...frame(0xc0, 3, 2)]],
  [
    "progressive JPEG with a preview",
    [0xff, 0xd8, 0xff, 0xe1, 0, 2 + preview.length, ...preview, ...frame(0xc2, 3, 2)],
  ],
  ["WebP", webp("VP8 ", [0, 0, 0, 0x9d, 1, 0x2a, 3, 0, 2, 0])],
  ["lossless WebP", webp("VP8L", [0x2f, 2, 0x40, 0, 0])],
  ["extended WebP", webp("VP8X", [0, 0, 0, 0, 2, 0, 0, 1, 0, 0])],
] as const)("checks the size of a 3 by 2 %s before decoding", async (_, header) => {
  const bytes = Uint8Array.of(0, ...header).subarray(1);
  const turned = { width: 2, height: 3 };
  const decode = vi.fn().mockResolvedValue(turned);
  vi.stubGlobal("createImageBitmap", decode);
  expect(await imageIn(bytes, 5)).toBeUndefined();
  expect(decode).not.toHaveBeenCalled();
  expect(await imageIn(bytes, 6)).toBe(turned);
  expect(decode).toHaveBeenCalledWith(expect.any(Blob), { imageOrientation: "from-image" });
});

it("refuses an unreadable size, and still checks the decoded size", async () => {
  const close = vi.fn();
  const decode = vi.fn().mockResolvedValue({ width: 4, height: 2, close });
  vi.stubGlobal("createImageBitmap", decode);
  expect(await imageIn(Uint8Array.from(png.slice(0, -1)), 6)).toBeUndefined();
  expect(await imageIn(Uint8Array.of(0xff, 0xd8, 0xff), 6)).toBeUndefined();
  expect(await imageIn(Uint8Array.from(webp("VP8X", [])), 6)).toBeUndefined();
  expect(decode).not.toHaveBeenCalled();
  expect(await imageIn(Uint8Array.from(png), 6)).toBeUndefined();
  expect(close).toHaveBeenCalledOnce();
});

it("does not start a worker if this web view lacks SIMD", async () => {
  const worker = vi.fn();
  const validate = vi.fn().mockReturnValue(false);
  vi.stubGlobal("Worker", worker);
  vi.stubGlobal("createImageBitmap", vi.fn());
  vi.stubGlobal("WebAssembly", { validate });
  await expect(start()).rejects.toThrow("enter the figures by hand");
  expect(validate).toHaveBeenCalledOnce();
  expect(worker).not.toHaveBeenCalled();
});

function twoPages() {
  const take = vi.fn();
  const getPage = vi.fn(async () => ({
    _renderPageChunk: take,
    getAnnotations: async () => [],
    getOperatorList: async () => ({ fnArray: [], argsArray: [] }),
    getViewport: () => ({ width: 612, height: 792, transform: [1, 0, 0, -1, 0, 792] }),
    rotate: 0,
    cleanup: vi.fn(),
  }));
  vi.mocked(getDocumentProxy).mockResolvedValueOnce({
    numPages: 2,
    getMetadata: async () => ({ info: {} }),
    getOptionalContentConfig: async () => ({}),
    getPage,
    destroy: async () => {},
  } as unknown as Pdf);
  return { getPage, take };
}

it("marks pages over the limit unread without opening them", async () => {
  expect(CHAT_LIMITS).toEqual({ pages: 40, pictures: 15 });
  const { getPage } = twoPages();
  const read = await readPdf(new Uint8Array(), { pages: 1, pictures: 0 });
  expect(read).toMatchObject({
    pages: [
      { number: 1, words: [] },
      { number: 2, refused: "limit" },
    ],
  });
  expect(getPage).toHaveBeenCalledExactlyOnceWith(1);
});

it("does not render another scan after the picture budget is spent", async () => {
  const render = vi.fn();
  const page = { render } as unknown as PdfPage;
  const read = await lookAt(
    { boxes: [[0, 0, 612, 792]], isWhole: true, isNeeded: true },
    { page, rotation: 0 },
    [],
    { pictures: 0, read: new Map() },
  );
  expect(read).toEqual({ refused: "limit" });
  expect(render).not.toHaveBeenCalled();
});

it("counts the parts of one page across chunks, starting over on the next page", async () => {
  const { take } = twoPages();
  const pdf = await openPdf(new Uint8Array());
  try {
    const chunk = async (number: number) =>
      (
        (await pdf.page(number)) as unknown as {
          _renderPageChunk: (chunk: { length: number }) => void;
        }
      )._renderPageChunk;
    const first = await chunk(1);
    expect(PARTS).toBe(1_000_000);
    first({ length: PARTS - 1 });
    first({ length: 1 });
    expect(() => first({ length: 1 })).toThrow("too many parts on a page");
    const next = await chunk(2);
    next({ length: 1 });
    expect(take).toHaveBeenCalledTimes(3);
  } finally {
    await pdf.close();
  }
});

it("keeps resized and simultaneous canvases inside one pixel budget", async () => {
  const sizes: number[] = [];
  let made = 0;
  class Canvas {
    constructor(
      private across: number,
      private down: number,
    ) {
      made += 1;
    }
    get width() {
      return this.across;
    }
    get height() {
      return this.down;
    }
    set width(value: number) {
      this.across = value;
      sizes.push(this.across * this.down);
    }
    set height(value: number) {
      this.down = value;
      sizes.push(this.across * this.down);
    }
    getContext() {
      return {};
    }
  }
  const postMessage = vi.fn();
  vi.stubGlobal("self", { postMessage });
  vi.stubGlobal("OffscreenCanvas", Canvas);
  const { CanvasFactory } = await drawing();
  const factory = new CanvasFactory();
  const picture = factory.create(2, 3);
  factory.reset(picture, 3, 2);
  factory.reset(picture, 2, 3);
  expect(Math.max(...sizes)).toBe(6);
  factory.destroy(picture);

  const first = factory.create(10_000, 10_000);
  factory.reset(first, 10_000, 15_000);
  factory.create(10_000, 10_000);
  expect(postMessage).not.toHaveBeenCalled();
  expect(() => factory.create(1, 1)).toThrow("too many canvases for a page");
  expect(made).toBe(3);
  expect(postMessage).toHaveBeenCalledExactlyOnceWith({ spent: true });
});
