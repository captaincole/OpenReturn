import { createHash } from "node:crypto";
import type { DocumentRead, Limits } from "./page";
import { readPdf } from "./pdf";
import { readPicture } from "./picture";

/*
 * Reads a file on this computer. It never throws: a fault is a refusal, so a
 * caller has one thing to handle and nothing of the file in an error.
 */

/* A year's brokerage statement fits; so does a phone's worth of photos. */
export const CHAT_LIMITS: Limits = { pages: 40, pictures: 15 };

/* What the file is, by its first bytes. The type a browser gives comes from the name. */
function typeOf(bytes: Uint8Array): "pdf" | "picture" | undefined {
  const start = Buffer.from(bytes.subarray(0, 1024)).toString("latin1");
  /* A PDF may have a few bytes before its header. */
  if (start.includes("%PDF-")) return "pdf";
  const webp = start.startsWith("RIFF") && start.slice(8, 12) === "WEBP";
  if (start.startsWith("\xff\xd8\xff") || start.startsWith("\x89PNG") || webp) return "picture";
  return undefined;
}

/* A photo has no size in points: it is read as if it were as wide as a letter page. */
const LETTER_WIDTH = 612;

async function readPhoto(bytes: Uint8Array): Promise<DocumentRead> {
  const read = await readPicture(bytes, LETTER_WIDTH);
  if ("refused" in read) return read;
  return { pages: [{ number: 1, width: LETTER_WIDTH, ...read }] };
}

async function read(bytes: Uint8Array, limits: Limits): Promise<DocumentRead> {
  const type = typeOf(bytes);
  if (!type) return { refused: "type" };
  try {
    return await (type === "pdf" ? readPdf(bytes, limits) : readPhoto(bytes));
  } catch (error) {
    /* The class only: the message may quote the document. */
    const name = error instanceof Error ? error.constructor.name : typeof error;
    console.error(`[documents] a file could not be read: ${name}`);
    return { refused: "failed" };
  }
}

/*
 * A thread from before redaction was on replays its files on every request, so
 * the last few files are kept, by their content.
 */
const KEPT = 20;
const kept = new Map<string, Promise<DocumentRead>>();

export function readDocument(bytes: Uint8Array, limits = CHAT_LIMITS): Promise<DocumentRead> {
  const key = createHash("sha256").update(bytes).update(JSON.stringify(limits)).digest("hex");
  const reading = kept.get(key) ?? read(bytes, limits);
  /* Last used, last to go. */
  kept.delete(key);
  kept.set(key, reading);
  if (kept.size > KEPT) kept.delete(kept.keys().next().value!);
  return reading;
}
