/* A page is drawn also when the window gets no frame from the screen. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { drawEvenCovered } from "../../../src/core/coveredWindow";

/* A window whose screen gives a frame only when the test says so. */
let frames: Map<number, () => void>;
let page: EventTarget & { hidden: boolean };

beforeEach(() => {
  frames = new Map();
  let id = 0;
  page = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", {
    requestAnimationFrame: (callback: () => void) => {
      frames.set(++id, callback);
      return id;
    },
    cancelAnimationFrame: (one: number) => frames.delete(one),
  });
});
afterEach(() => vi.unstubAllGlobals());

/* What pdf.js does: a part of the page in each frame. */
async function drawInFrames(parts: number): Promise<number> {
  let drawn = 0;
  for (; drawn < parts; drawn++)
    await new Promise<unknown>((resolve) => window.requestAnimationFrame(resolve));
  return drawn;
}

const nextFrame = () => {
  const now = [...frames.values()];
  frames.clear();
  now.forEach((draw) => draw());
};
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

describe("drawing in a covered window", () => {
  it("goes on with no frame from the screen", async () => {
    page.hidden = true;
    expect(await drawEvenCovered(() => drawInFrames(3))).toBe(3);
  });

  it("goes on when the window is covered in the middle", async () => {
    const drawing = drawEvenCovered(() => drawInFrames(3));
    nextFrame();
    await settle();
    page.hidden = true;
    page.dispatchEvent(new Event("visibilitychange"));
    expect(await drawing).toBe(3);
  });

  it("serves everything that waits with one message", async () => {
    page.hidden = true;
    const sent = vi.spyOn(MessagePort.prototype, "postMessage");
    const fiftyPages = () => Promise.all(Array.from({ length: 50 }, () => drawInFrames(1)));
    await drawEvenCovered(fiftyPages);
    expect(sent.mock.calls.length).toBe(1);
    sent.mockRestore();
  });

  it("waits for the screen in a window that is in sight, and gives the window back", async () => {
    const before = window.requestAnimationFrame;
    let done = false;
    const drawing = drawEvenCovered(() => drawInFrames(2)).then(() => (done = true));
    await settle();
    expect(done).toBe(false);
    nextFrame();
    await settle();
    nextFrame();
    await drawing;
    expect(window.requestAnimationFrame).toBe(before);
  });
});
