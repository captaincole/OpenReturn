/* One setting in the page, shared by the reader, tools and judges. */
let local = false;
let uncovered: AbortController | undefined;

export const isReadHere = () => local;

export function followReadHere(on: boolean): void {
  local = on;
  if (on) {
    uncovered?.abort(new Error("Local reading was turned on. Retry the question or review."));
    uncovered = undefined;
  }
}

/*
 * Capture before preparing a question or review. A run started with uncovered input
 * must stop even if the person switches back before the next judge is called.
 */
export function stopOnLocalReading(): AbortSignal | undefined {
  if (local) return undefined;
  uncovered ??= new AbortController();
  return uncovered.signal;
}
