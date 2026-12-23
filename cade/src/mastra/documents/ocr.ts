import { createRequire } from "node:module";
import path from "node:path";
import { Worker } from "node:worker_threads";
import type { Gray } from "./gray";

/*
 * Reads print from a picture with Tesseract, in a thread of this process. The engine,
 * the thread's script and the language data are files of two npm packages; nothing is
 * fetched. Left to itself tesseract.js gets the language data from a CDN, so its own
 * client is not used: this one names every file, and turns a thread that dies into an
 * error, where that one waits for ever or ends the process.
 */

/* A letter as read, how sure the engine is of it, from 0 to 100, and where it stands. */
export interface Letter {
  text: string;
  sure: number;
  x0: number;
  x1: number;
}

/* A word with its box in pixels. */
export interface Print {
  text: string;
  sure: number;
  letters: Letter[];
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const { resolve } = createRequire(import.meta.url);
/*
 * The thread runs the package's own script, with nothing said on the console: the engine
 * remarks on lines that it could not read, which is of no use here. The packages are looked
 * for when there is a picture to read: a server without them can do everything else.
 */
const program = () => `
  process.stdout.write = process.stderr.write = () => true;
  require(${JSON.stringify(resolve("tesseract.js/src/worker-script/node/index.js"))});
`;
/* The neural reader only, in whole numbers: three megabytes, and as good on print as the full one. */
const LANGUAGE = "4.0.0_best_int";

type Answer = { jobId: number; status: "resolve" | "reject" | "progress"; data: unknown };

class Reader {
  private readonly thread = new Worker(program(), { eval: true });
  private jobs = 0;
  private waiting?: { id: number; done: (data: unknown) => void; fail: (error: Error) => void };
  ended = false;

  constructor() {
    this.thread.on("message", ({ jobId, status, data }: Answer) => {
      if (jobId !== this.waiting?.id || status === "progress") return;
      if (status === "resolve") this.waiting.done(data);
      else this.fail();
    });
    this.thread.on("error", () => this.fail());
    this.thread.on("exit", () => {
      this.ended = true;
      this.fail();
    });
  }

  /* The engine's own words are left out: an error is no place for what a page says. */
  private fail() {
    this.waiting?.fail(new Error("the OCR engine failed"));
  }

  /* One question at a time. The process may end while the thread waits for one, not while it works. */
  async ask(action: string, payload: unknown): Promise<unknown> {
    this.jobs += 1;
    this.thread.ref();
    try {
      return await new Promise((done, fail) => {
        this.waiting = { id: this.jobs, done, fail };
        this.thread.postMessage({ workerId: "ocr", jobId: this.jobs, action, payload });
        if (this.ended) this.fail();
      });
    } finally {
      this.waiting = undefined;
      this.thread.unref();
    }
  }

  async start(): Promise<this> {
    const langPath = path.join(
      path.dirname(resolve("@tesseract.js-data/eng/package.json")),
      LANGUAGE,
    );
    await this.ask("load", { options: { lstmOnly: true } });
    /* "none": else it writes the unpacked data into the working folder. */
    const options = { langPath, cacheMethod: "none", gzip: true, lstmOnly: true };
    await this.ask("loadLanguage", { langs: "eng", options });
    await this.ask("initialize", { langs: "eng", oem: 1 });
    return this;
  }

  stop() {
    this.fail();
    void this.thread.terminate();
  }
}

let reader: Reader | undefined;

function stopReader(): void {
  reader?.stop();
  reader = undefined;
}

/* After a minute with nothing to read the thread goes, and its memory with it. */
const IDLE_MS = 60_000;
/* A page takes seconds. On one that is all grain and shadow the engine may not end. */
const LIMIT_MS = 120_000;
let idle: NodeJS.Timeout | undefined;
let isLate = false;
let last: Promise<unknown> = Promise.resolve();

/*
 * Runs the work that reads one picture, alone: a picture and the thread take some hundred
 * megabytes, and two at once would take no less time. An error or the time limit ends the
 * thread, and the next picture gets a new one.
 */
export function inTurn<Result>(work: () => Promise<Result>): Promise<Result> {
  const alone = async () => {
    clearTimeout(idle);
    isLate = false;
    const late = setTimeout(() => {
      isLate = true;
      stopReader();
    }, LIMIT_MS);
    try {
      return await work();
    } catch (error) {
      stopReader();
      throw error;
    } finally {
      clearTimeout(late);
      idle = setTimeout(stopReader, IDLE_MS).unref();
    }
  };
  const next = last.then(alone);
  last = next.catch(() => {});
  return next;
}

/*
 * What to look for: print anywhere on a form, in no order, or one line of it. These are
 * the engine's page segmentation modes 11 and 7.
 */
const MODES = { page: "11", line: "7" } as const;

interface Found {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}
interface Block {
  paragraphs: { lines: { words: (Found & { symbols: Found[] })[] }[] }[];
}

const printOf = ({ text, confidence, bbox, symbols }: Found & { symbols: Found[] }): Print => ({
  text,
  sure: confidence,
  letters: symbols.map((each) => ({
    text: each.text,
    sure: each.confidence,
    x0: each.bbox.x0,
    x1: each.bbox.x1,
  })),
  ...bbox,
});

/* The print in a picture. Only inside of `inTurn`. */
export async function printIn(
  { width, height, data }: Gray,
  look: keyof typeof MODES,
): Promise<Print[]> {
  if (isLate) throw new Error("a picture took too long to read");
  if (!reader || reader.ended) {
    reader = new Reader();
    await reader.start();
  }
  /* A gray picture as a file with no compression, which costs nothing to write or read. */
  const image = Buffer.concat([Buffer.from(`P5 ${width} ${height} 255\n`), data]);
  const { blocks } = (await reader.ask("recognize", {
    image: new Uint8Array(image),
    options: { tessedit_pageseg_mode: MODES[look], user_defined_dpi: "300" },
    output: { text: false, blocks: true },
  })) as { blocks: Block[] | null };
  return (blocks ?? [])
    .flatMap((block) => block.paragraphs.flatMap(({ lines }) => lines))
    .flatMap(({ words }) => words.map(printOf));
}
