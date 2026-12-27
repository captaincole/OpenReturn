/* A drawing surface for synthetic fixtures in Vitest without a window. */
import type { Canvas } from "@napi-rs/canvas";
import { vi } from "vitest";

const { imageIn, PARTS } = await vi.importActual<
  typeof import("../../src/mastra/documents/canvas")
>("../../src/mastra/documents/canvas");
export { imageIn, PARTS };

export async function canvasOf(width: number, height: number): Promise<Canvas> {
  const { createCanvas } = await import("@napi-rs/canvas");
  return createCanvas(width, height);
}

vi.stubGlobal("createImageBitmap", async (blob: Blob) => {
  const image = new (await import("@napi-rs/canvas")).Image();
  let damaged = false;
  image.onerror = () => (damaged = true);
  image.src = Buffer.from(await blob.arrayBuffer());
  if (damaged || !image.width) throw new Error("damaged");
  await image.decode();
  return image;
});

export async function drawing() {
  const { createIsomorphicCanvasFactory } = await import("unpdf");
  return { CanvasFactory: await createIsomorphicCanvasFactory(() => import("@napi-rs/canvas")) };
}
