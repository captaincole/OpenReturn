/*
 * macOS stops drawing a window that is covered or minimized, so nothing there gets a frame.
 * pdf.js draws each part of a page in a frame, and would wait until the person comes back.
 * While a page is drawn, window.requestAnimationFrame is ours. pdf.js is the only code of the
 * app that asks for frames: an animation loop in a screen would run without a pause here.
 */

let users = 0;
let restore: (() => void) | null = null;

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

  /*
   * A message is not slowed in a covered window, as a timer is. One message is one frame: it
   * runs what waits now, and what that asks for waits for the next one.
   */
  const { port1, port2 } = new MessageChannel();
  let sent = false;
  port1.onmessage = () => {
    sent = false;
    [...waiting.keys()].forEach(run);
  };
  const askIfCovered = () => {
    if (sent || !document.hidden || waiting.size === 0) return;
    sent = true;
    port2.postMessage(null);
  };

  window.requestAnimationFrame = (callback) => {
    const id = request.call(window, () => run(id));
    waiting.set(id, callback);
    askIfCovered();
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    waiting.delete(id);
    cancel.call(window, id);
  };
  document.addEventListener("visibilitychange", askIfCovered);
  return () => {
    document.removeEventListener("visibilitychange", askIfCovered);
    port1.close();
    port2.close();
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
