/* Only the worker opens documents. It has no database or model key. */
import type { Sent } from "./apart";
import { worksFor } from "./readerJob";
import { spend } from "./spend";

const work = worksFor(async (said) => self.postMessage({ said } satisfies Sent));
self.addEventListener("message", ({ data }) => work(data));
/* What nobody caught leaves the reader in an unknown state. */
self.addEventListener("unhandledrejection", () => spend());
