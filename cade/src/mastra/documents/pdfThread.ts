import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { MessageChannel, type TransferListItem, Worker } from "node:worker_threads";

/*
 * Opens a PDF with its parser on a thread of its own. A broken or hostile file can keep
 * the parser busy for hours or make it fill the memory: two kilobytes are enough for
 * that. A thread can be stopped, and the server answers others in the meantime.
 */

export type Pdf = Awaited<ReturnType<(typeof import("unpdf"))["getDocumentProxy"]>>;
export type PdfPage = Awaited<ReturnType<Pdf["getPage"]>>;

export interface OpenPdf {
  pdf: Pdf;
  /* A page, by its number from 1. Each gives the file a little more time. */
  page(number: number): Promise<PdfPage>;
  /* The result of work on the thread. Throws once the file has had its time. */
  within<Result>(work: Promise<Result>): Promise<Result>;
  /* Whether the parser had to leave something out of the page last asked for. */
  hasLost(): boolean;
  close(): Promise<void>;
}

/*
 * The parser may take this long over a page, in milliseconds. Over a file it may take that
 * and the second number for each page: a full Form 1040 takes 200, a scan 1,000 or more.
 */
const TIME = 60_000;
const PER_PAGE = 5_000;
/* The instructions of a page. Page 1 of a filled Form 1040 has 8,000. */
const INSTRUCTIONS = 400_000;
const MEGABYTES = 1024;
/*
 * That limit leaves out raw bytes, and a megabyte can unpack to a thousand. So the growth of
 * the whole process is watched too, a few times a second.
 */
const GROWTH = 1.5 * 1024 ** 3;
const WATCH = 250;
/* A page of letter size at 1200 dots per inch. A larger image is not decoded. */
const PIXELS = 140_000_000;
/* A thread that is warm reads the next file ten times as fast. One is kept this long. */
const KEPT = 60_000;

/* The thread was stopped, so nothing more of the file can be read. */
export class Stopped extends Error {}

/*
 * What the thread runs: pdf.js's own parser, listening on the port it is given.
 *
 * pdf.js reads on when a part of a page can't be read, and only says so on the console,
 * often with words from the file. Those stay on the thread. What comes out is that
 * something was lost, on the same port, so ahead of the page it was lost from.
 */
const PARSER = `
  const { workerData } = require("node:worker_threads");
  const { parser, port } = workerData;
  const lost = new RegExp(
    [
      "flate stream",
      "ignoring (?:XObject|errors during|sub-stream|annotation data|the rest of the image)",
      "Unable to decode",
      "exceeded maximum allowed size",
      "Image dimensions are missing",
      "loadFont - ",
      "Font .* is not available",
      "Type3 font resource",
      "Filter .* is not supported",
      "Invalid stream",
    ].join("|"),
  );
  for (const name of ["log", "info", "warn", "error"])
    console[name] = (text) => lost.test(String(text)) && port.postMessage({ lost: true });
  import(parser).then(() =>
    globalThis.pdfjsWorker.WorkerMessageHandler.initializeFromPort(port));
`;
/* Everything that pdf.js can say. */
const VERBOSE = 5;

/* A path, not a name: a thread made from a string has no folder of its own to look a name up from. */
const parser = () =>
  new URL("pdfjs.mjs", pathToFileURL(createRequire(import.meta.url).resolve("unpdf"))).href;

interface Message {
  lost?: true;
  /* A part of a page's instructions. */
  chunk?: { fnArray?: number[]; lastChunk?: boolean };
}

async function startThread() {
  const { PDFWorker } = await import("unpdf/pdfjs");
  const { port1: port, port2 } = new MessageChannel();
  const thread = new Worker(PARSER, {
    eval: true,
    workerData: { parser: parser(), port: port2 },
    transferList: [port2 as unknown as TransferListItem],
    resourceLimits: { maxOldGenerationSizeMb: MEGABYTES },
  });
  const state = { hasLost: false, isStopped: false };
  let fail = (_: Error) => {};
  const stopped = new Promise<never>((_, reject) => (fail = reject));
  stopped.catch(() => {});
  const stop = () => {
    state.isStopped = true;
    fail(new Stopped());
  };
  thread.on("error", stop).on("exit", stop);
  let instructions = 0;
  port.on("message", ({ lost, chunk }: Message) => {
    state.hasLost ||= !!lost;
    instructions += chunk?.fnArray?.length ?? 0;
    if (instructions > INSTRUCTIONS) stop();
    if (chunk?.lastChunk) instructions = 0;
  });
  const end = async () => {
    port.close();
    await thread.terminate();
  };
  /* A file that is open, or a thread that is kept, keeps no process from its end. */
  thread.unref();
  port.unref();
  const worker = new PDFWorker({ port: port as never, verbosity: VERBOSE });
  return { worker, state, stopped, stop, end };
}
type Thread = Awaited<ReturnType<typeof startThread>>;

let kept: { thread: Thread; timer: NodeJS.Timeout } | undefined;

function takeThread(): Promise<Thread> | Thread {
  if (!kept) return startThread();
  const { thread, timer } = kept;
  kept = undefined;
  clearTimeout(timer);
  return thread.state.isStopped ? startThread() : thread;
}

async function keepThread(thread: Thread) {
  if (thread.state.isStopped || kept) return thread.end();
  const timer = setTimeout(() => {
    kept = undefined;
    void thread.end();
  }, KEPT);
  timer.unref();
  kept = { thread, timer };
}

export async function openPdf(bytes: Uint8Array): Promise<OpenPdf> {
  const { createIsomorphicCanvasFactory, getDocumentProxy } = await import("unpdf");
  const thread = await takeThread();
  const { worker, state, stopped, stop } = thread;
  let left = TIME;
  const most = process.memoryUsage.rss() + GROWTH;
  const within = async <Result>(work: Promise<Result>): Promise<Result> => {
    const start = performance.now();
    const timer = setTimeout(stop, Math.max(0, left));
    const watch = setInterval(() => process.memoryUsage.rss() > most && stop(), WATCH);
    try {
      return await Promise.race([work, stopped]);
    } finally {
      clearTimeout(timer);
      clearInterval(watch);
      left -= performance.now() - start;
    }
  };
  state.hasLost = false;
  try {
    const pdf = await within(
      getDocumentProxy(new Uint8Array(bytes), {
        worker,
        /* Nothing on this side's console: it would quote the file. */
        verbosity: 0,
        /* Says which letters a font names (pdfLetters.ts). */
        fontExtraProperties: true,
        maxImageSize: PIXELS,
        /* A page is drawn on it where it must be looked at; pdf.js wants it from the start. */
        CanvasFactory: await createIsomorphicCanvasFactory(() => import("@napi-rs/canvas")),
      }),
    );
    const page = (number: number) => {
      left = Math.min(TIME, left + PER_PAGE);
      state.hasLost = false;
      return within(pdf.getPage(number));
    };
    const close = async () => {
      if (!state.isStopped) await within(pdf.destroy()).catch(() => {});
      await keepThread(thread);
    };
    return { pdf, page, within, hasLost: () => state.hasLost, close };
  } catch (error) {
    await keepThread(thread);
    throw error;
  }
}
