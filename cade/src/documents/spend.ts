import type { Sent } from "./apart";

/* Said in the worker that reads files: it is of no more use, and the page ends it (apart.ts). */
export const spend = () => self.postMessage({ spent: true } satisfies Sent);
