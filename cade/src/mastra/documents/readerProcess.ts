import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import { decoded } from "./decode";
import { sayFaultsTo, tellFault } from "./faults";
import type { DocumentRead, Limits } from "./page";
import { type Progress, readPdf } from "./pdf";
import { pageOf, readingOf } from "./picture";

/*
 * The process that reads files, one after the other: reader.ts starts it, sends it jobs, and
 * ends it when one takes too long. All that can hang, fill the memory or end a process on a
 * hostile file is done here: the parser, drawing, the decoder, the work on pixels and OCR.
 *
 * It loads this module and what this imports. So nothing here may be shared with the
 * server's own modules but types: a bundler puts what is shared into the server's file, and
 * this process would load, and start, the server.
 */

/* For the server, which has to load this as one module: how to start a process on it. */
export { nodeFor } from "./install";
/* This module as a file, wherever a build has put it. */
export const PROGRAM = fileURLToPath(import.meta.url);
/* Told to the process that is to serve: the server loads this module too, to learn where it is. */
export const SERVE = "read-documents";

export interface Job {
  bytes: Uint8Array;
  type: "pdf" | "picture";
  limits: Limits;
  /* The first page to read, from 1. */
  from: number;
}

/* What the process says while it reads: first that it has the file, last `read`, with the pages before it. */
export type Said = { began: true } | Progress | { fault: string } | { read: DocumentRead };

/* Done when it is on its way: else a page that hangs would keep back the ones before it. */
const say = (said: Said) => new Promise<void>((done) => process.send!(said, () => done()));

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

async function read({ bytes, type, limits, from }: Job): Promise<DocumentRead> {
  try {
    if (type === "picture") return await readPhoto(bytes);
    const read = await readPdf(bytes, limits, { from, say });
    return "refused" in read ? read : { pages: [] };
  } catch (error) {
    tellFault("a file could not be read", error);
    return { refused: "failed" };
  }
}

/*
 * The most memory that it may take, in bytes. A page takes half a gigabyte, and one that was
 * scanned at 1200 dots an inch takes two. The limits that a Node knows leave out what a canvas
 * takes, so the process is watched as a whole, by a thread of its own: this one may be busy for
 * minutes. It also ends the process when the server has gone.
 */
const MEMORY = 3 * 1024 ** 3;
const WATCH = `
  const parent = process.ppid;
  setInterval(() => {
    if (process.memoryUsage.rss() > ${MEMORY} || process.ppid !== parent)
      process.kill(process.pid, "SIGKILL");
  }, 100);
`;

function serve() {
  new Worker(WATCH, { eval: true }).unref();
  sayFaultsTo((fault) => void say({ fault }));
  process.on("disconnect", () => process.exit());
  process.on("message", (job: Job) => {
    void say({ began: true });
    void read(job).then((end) => say({ read: end }));
  });
}

if (process.argv[2] === SERVE) serve();
