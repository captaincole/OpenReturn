import { decoded } from "./decode";
import { sayFaultsTo, tellFault } from "./faults";
import type { DocumentRead, Limits } from "./page";
import { type Progress, readPdf } from "./pdf";
import { pageOf, readingOf } from "./picture";

/* The worker does the parsing, drawing, decoding and OCR off the window thread. */

export interface Job {
  bytes: Uint8Array;
  type: "pdf" | "picture";
  limits: Limits;
  /* The first page to read, from 1. */
  from: number;
}

/* What it says while it reads: first that it has the file, last `read`, with the pages before it. */
export type Said = { began: true } | Progress | { fault: string } | { read: DocumentRead };

/* Done when it is on its way: else a page that hangs would keep back the ones before it. */
type Say = (said: Said) => Promise<void>;

/* More pixels than this on the longer side show nothing more of a page. */
const LONGEST = 4500;

async function readPhoto(bytes: Uint8Array): Promise<DocumentRead> {
  const picture = await decoded(bytes, LONGEST);
  if (!picture) return { refused: "damaged" };
  const read = pageOf(await readingOf(picture));
  if ("refused" in read) return read;
  const { width, height, words } = read;
  return { pages: [{ number: 1, width, height, words }] };
}

async function read({ bytes, type, limits, from }: Job, say: Say): Promise<DocumentRead> {
  try {
    if (type === "picture") return await readPhoto(bytes);
    const read = await readPdf(bytes, limits, { from, say });
    return "refused" in read ? read : { pages: [] };
  } catch (error) {
    tellFault("a file could not be read", error);
    return { refused: "failed" };
  }
}

/* What to do with each job, for one that says with `say` what comes of it. */
export function worksFor(say: Say): (job: Job) => void {
  sayFaultsTo((fault) => void say({ fault }));
  return (job) => {
    void say({ began: true });
    void read(job, say).then((end) => say({ read: end }));
  };
}
