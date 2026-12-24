import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { gunzipSync } from "node:zlib";
import { Missing } from "./faults";
import type { Gray } from "./gray";
import { engineFiles } from "./install";

/*
 * Reads print from a picture with Tesseract. The engine and the language data are files of
 * npm packages; nothing is fetched. Left to itself tesseract.js starts a thread and gets the
 * language data from a CDN, so its own client is not used: this one calls the script that
 * the thread would run, with every file in hand and no way to fetch one. A page that never
 * ends, or an engine that fills the memory, ends with the process (reader.ts).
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

type Answer = { status: "resolve" | "reject" | "progress"; data: unknown };
interface Script {
  setAdapter(adapter: { getCore: unknown }): void;
  dispatchHandlers(packet: object, answer: (answer: Answer) => void): void;
}
type Ask = (action: string, payload: object) => Promise<unknown>;

const load = createRequire(import.meta.url);
/* The packages are looked for when there is a picture to read: a server without them can do everything else. */
async function files() {
  try {
    const { script, core, language } = engineFiles();
    /* The script is the engine that it holds, so a new engine is a new copy of it. */
    delete load.cache[script];
    const [engine, getCore] = [load(script) as Script, load(core)];
    /* It keeps the core that it finds here, and would keep to itself that there is none. */
    await getCore(1, undefined, { progress: () => {} });
    engine.setAdapter({ getCore });
    return { engine, data: gunzipSync(readFileSync(language)) };
  } catch (error) {
    const [reason] = String(error).split("\n");
    throw new Missing(`the OCR engine is not installed as a whole (${reason})`);
  }
}

async function start(): Promise<Ask> {
  const { engine, data } = await files();
  /* The engine's own words are left out: an error is no place for what a page says. */
  const ask: Ask = (action, payload) =>
    new Promise((done, fail) =>
      engine.dispatchHandlers({ workerId: "ocr", action, payload }, ({ status, data: answer }) => {
        if (status === "resolve") done(answer);
        else if (status === "reject") fail(new Error("the OCR engine failed"));
      }),
    );
  await ask("load", { options: { lstmOnly: true } });
  /* "none": else it looks for the data in the working folder first, and writes it there. */
  await ask("loadLanguage", {
    langs: [{ code: "eng", data }],
    options: { cacheMethod: "none", lstmOnly: true },
  });
  await ask("initialize", { langs: "eng", oem: 1 });
  return ask;
}

/* Kept from picture to picture. One that failed is not. */
let engine: Promise<Ask> | undefined;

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

/* The print in a picture. */
export async function printIn(
  { width, height, data }: Gray,
  look: keyof typeof MODES,
): Promise<Print[]> {
  /* A gray picture as a file with no compression, which costs nothing to write or read. */
  const image = Buffer.concat([Buffer.from(`P5 ${width} ${height} 255\n`), data]);
  const job = {
    image: new Uint8Array(image),
    options: { tessedit_pageseg_mode: MODES[look], user_defined_dpi: "300" },
    output: { text: false, blocks: true },
  };
  engine ??= start();
  const read = engine.then((ask) => ask("recognize", job));
  read.catch(() => (engine = undefined));
  const { blocks } = (await read) as { blocks: Block[] | null };
  return (blocks ?? [])
    .flatMap((block) => block.paragraphs.flatMap(({ lines }) => lines))
    .flatMap(({ words }) => words.map(printOf));
}
