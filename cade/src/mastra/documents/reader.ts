import { type ChildProcess, fork } from "node:child_process";
import type { DocumentRead, Page, UnreadPage } from "./page";
import type { Job, Said } from "./readerProcess";

/*
 * Reads files in processes of their own (readerProcess.ts). A broken or hostile file can keep
 * a reader busy for hours, fill the memory, or end the process it is read in, and most of that
 * is in code that a timer of the same thread can't stop. A process can be stopped whatever it
 * does, and its memory goes with it. The server's own thread sends the bytes and gets words.
 */

/*
 * How long one page may take, or opening the file. A page takes seconds, a poor photo half a
 * minute; on one that is all grain and shadow the OCR engine may not end.
 */
const PAGE_MS = 120_000;
/* A process answers in a second or two. One that says nothing in this long is no reader. */
const START_MS = 30_000;
/* What a file may take on top of that, for each picture that is read of one: a slow computer needs less. */
const PICTURE_MS = 20_000;
/* So many files are read at once, so that one long scan is not in everyone's way. */
const AT_ONCE = 2;
/* A process that is warm reads the next file ten times as fast. After a minute with none it goes, and its memory with it. */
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

/* A process that waits for a file does not keep the server from its end; one that works does. */
function hold(child: ChildProcess, isHeld: boolean) {
  const way = isHeld ? "ref" : "unref";
  child[way]();
  child.channel?.[way]();
}

async function start(): Promise<ChildProcess> {
  const { nodeFor, PROGRAM, SERVE } = await import("./readerProcess");
  const child = fork(PROGRAM, [SERVE], {
    ...nodeFor(PROGRAM),
    /* Parsers quote the file on the console. What the log should say comes as a message. */
    stdio: ["ignore", "ignore", "ignore", "ipc"],
    serialization: "advanced",
  });
  return child.on("error", ({ code }: NodeJS.ErrnoException) =>
    console.error(`[documents] the reader could not be started: ${code}`),
  );
}

const idle = new Map<ChildProcess, NodeJS.Timeout>();
function warm(): ChildProcess | undefined {
  for (const [child, timer] of idle) {
    clearTimeout(timer);
    idle.delete(child);
    if (child.connected) return child;
  }
  return undefined;
}
function keep(child: ChildProcess) {
  const end = () => idle.delete(child) && child.kill();
  idle.set(child, setTimeout(end, IDLE_MS).unref());
}

/* Has the process read a file, and gives what it says last: nothing when it ended before that, or was stopped. */
async function ask(
  child: ChildProcess,
  job: Job,
  { end, signal }: { end: number; signal?: AbortSignal },
  hear: (said: Exclude<Said, { read: unknown }>) => void,
): Promise<DocumentRead | undefined> {
  const stop = () => void child.kill("SIGKILL");
  let timer: NodeJS.Timeout | undefined;
  const wait = (most: number) => {
    clearTimeout(timer);
    timer = setTimeout(stop, Math.min(most, end - performance.now()));
  };
  signal?.addEventListener("abort", stop);
  hold(child, true);
  try {
    return await new Promise((done) => {
      child.once("close", () => done(undefined));
      child.on("message", (said: Said) => {
        wait(PAGE_MS);
        if ("read" in said) done(said.read);
        else hear(said);
      });
      wait(START_MS);
      child.send(job, () => {});
    });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
    child.removeAllListeners("message").removeAllListeners("close");
    hold(child, false);
  }
}

/* Whether the file broke the process, as damaged ones do: not one that was stopped, by us or for want of memory. */
const BROKEN = new Set<string>(["SIGSEGV", "SIGBUS", "SIGILL", "SIGFPE", "SIGABRT"]);
const isBroken = ({ signalCode, exitCode }: ChildProcess) =>
  signalCode ? BROKEN.has(signalCode) : Number(exitCode) > 128;

/*
 * The pages of a file, or why there are none. A page that the process had to be stopped on is
 * lost, and the next one is read by a new process, until the file has had its time. When `signal`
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
        /* On a damaged picture the decoder may end the process a moment later, with the next file in it. */
        if ("refused" in read && read.refused === "damaged") child.kill("SIGKILL");
        else keep(child);
        return "refused" in read ? read : { pages: [...pages, ...read.pages] };
      }
      signal?.throwIfAborted();
      /* It had read before, and ended just as this file was on its way. */
      if (kept && !hasBegun) continue;
      const why = child.signalCode ?? child.exitCode;
      console.error(
        hasBegun
          ? `[documents] the reader ended on page ${pages.length + 1}: ${why}`
          : `[documents] the reader did not answer: ${why}. Does READER_NODE_PATH name a Node?`,
      );
      if (!count) return { refused: isBroken(child) ? "damaged" : "failed" };
      /* The page that it ended on, and the rest too when the file has had its time. */
      const isLate = performance.now() >= end;
      const last = isLate ? count : Math.min(count, pages.length + 1);
      while (pages.length < last)
        pages.push({ number: pages.length + 1, refused: isLate ? "limit" : "failed" });
      if (pages.length === count) return { pages };
    }
  });
}
