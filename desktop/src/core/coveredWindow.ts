/*
 * macOS stops drawing a window that is covered or minimized, so nothing there gets a frame.
 * pdf.js draws each part of a page in a frame, and would wait until the person comes back.
 */

let users = 0;
let restore: (() => void) | null = null;

/* A message is not slowed in a covered window, as a timer is. */
function soon(work: () => void): void {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => {
    port1.close();
    work();
  };
  port2.postMessage(null);
}

/* Each frame comes from the screen, or at once when the window is or becomes covered. */
function giveFrames(): () => void {
  const { requestAnimationFrame: request, cancelAnimationFrame: cancel } = window;
  const waiting = new Map<number, FrameRequestCallback>();
  const run = (id: number) => {
    const callback = waiting.get(id);
    if (!callback) return;
    cancel.call(window, id);
    waiting.delete(id);
    callback(performance.now());
  };
  const runAllIfCovered = () => {
    if (document.hidden) for (const id of [...waiting.keys()]) soon(() => run(id));
  };
  window.requestAnimationFrame = (callback) => {
    const id = request.call(window, () => run(id));
    waiting.set(id, callback);
    runAllIfCovered();
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    waiting.delete(id);
    cancel.call(window, id);
  };
  document.addEventListener("visibilitychange", runAllIfCovered);
  return () => {
    document.removeEventListener("visibilitychange", runAllIfCovered);
    Object.assign(window, { requestAnimationFrame: request, cancelAnimationFrame: cancel });
  };
}

/** Runs work that draws, so that it also goes on in a covered window. */
export async function drawEvenCovered<T>(work: () => Promise<T>): Promise<T> {
  if (users === 0) restore = giveFrames();
  users += 1;
  try {
    return await work();
  } finally {
    users -= 1;
    if (users === 0) restore?.();
  }
}
