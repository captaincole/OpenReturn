import { type Apart, start } from "./apart";
import type { DocumentRead, Page, UnreadPage } from "./page";
import type { Job, Said } from "./readerJob";

/* Keep the page responsive even when a document cannot be read. */

/*
 * How long one page may take, or opening the file. A page takes seconds, a poor photo half a
 * minute; on one that is all grain and shadow the OCR engine may not end.
 */
const PAGE_MS = 120_000;
/* A worker answers in a second or two. One that says nothing in this long is no reader. */
const START_MS = 30_000;
/* What a file may take on top of that, for each picture that is read of one: a slow computer needs less. */
const PICTURE_MS = 20_000;
/* So many files are read at once, so that one long scan is not in everyone's way. */
const AT_ONCE = 2;
/* A worker that is warm reads the next file ten times as fast. After a minute with none it goes, and its memory with it. */
const IDLE_MS = 60_000;

let busy = 0;
const waiting: Array<() => void> = [];
async function inTurn<Result>(work: () => Promise<Result>): Promise<Result> {
  if (busy < AT_ONCE) busy += 1;
  else await new Promise<void>((go) => waiting.push(go));
  try {
    return await work();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else busy -= 1;
  }
}

const idle = new Map<Apart, ReturnType<typeof setTimeout>>();
function warm(): Apart | undefined {
  for (const [child, timer] of idle) {
    clearTimeout(timer);
    idle.delete(child);
    if (child.isThere()) return child;
  }
  return undefined;
}
function keep(child: Apart) {
  const timer = setTimeout(() => idle.delete(child) && child.stop(), IDLE_MS);
  idle.set(child, timer);
}

/* Has the worker read a file, and gives what it says last: nothing when it ended before that, or was stopped. */
async function ask(
  child: Apart,
  job: Job,
  { end, signal }: { end: number; signal?: AbortSignal },
  hear: (said: Exclude<Said, { read: unknown }>) => void,
): Promise<DocumentRead | undefined> {
  const stop = () => child.stop();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const wait = (most: number) => {
    clearTimeout(timer);
    timer = setTimeout(stop, Math.min(most, end - performance.now()));
  };
  signal?.addEventListener("abort", stop);
  try {
    return await new Promise((done) => {
      wait(START_MS);
      child.work(
        job,
        (said) => {
          wait(PAGE_MS);
          if ("read" in said) done(said.read);
          else hear(said);
        },
        () => done(undefined),
      );
    });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
    child.rest();
  }
}

/*
 * The pages of a file, or why there are none. A page that the worker had to be stopped on is
 * lost, and the next one is read by a new worker, until the file has had its time. When `signal`
 * says that nobody waits for it any more, it stops and throws.
 */
export function readApart(
  { bytes, type, limits }: Omit<Job, "from">,
  signal?: AbortSignal,
): Promise<DocumentRead> {
  return inTurn(async () => {
    const pages: Array<Page | UnreadPage> = [];
    const end = performance.now() + PAGE_MS + limits.pictures * PICTURE_MS;
    let count = 0;
    let { pictures } = limits;
    for (;;) {
      signal?.throwIfAborted();
      const kept = warm();
      const child = kept ?? (await start());
      let hasBegun = false;
      const job = { bytes, type, limits: { ...limits, pictures }, from: pages.length + 1 };
      const read = await ask(child, job, { end, signal }, (said) => {
        if ("began" in said) hasBegun = true;
        else if ("fault" in said) console.error(said.fault);
        else if ("count" in said) ({ count } = said);
        else {
          ({ pictures } = said);
          pages.push(said.page);
        }
      });
      if (read) {
        /* On a damaged picture the decoder may end the worker a moment later, with the next file in it. */
        if ("refused" in read && read.refused === "damaged") child.stop();
        else keep(child);
        return "refused" in read ? read : { pages: [...pages, ...read.pages] };
      }
      signal?.throwIfAborted();
      /* It had read before, and ended just as this file was on its way. */
      if (kept && !hasBegun) continue;
      const why = child.ending();
      console.error(
        hasBegun
          ? `[documents] the reader ended on page ${pages.length + 1}: ${why}`
          : `[documents] the reader did not answer: ${why}.`,
      );
      if (!count) return { refused: "failed" };
      /* The page that it ended on, and the rest too when the file has had its time. */
      const isLate = performance.now() >= end;
      const last = isLate ? count : Math.min(count, pages.length + 1);
      while (pages.length < last)
        pages.push({ number: pages.length + 1, refused: isLate ? "limit" : "failed" });
      if (pages.length === count) return { pages };
    }
  });
}
