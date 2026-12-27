import type { DocumentRead, Limits } from "./page";
import { readApart } from "./reader";

/*
 * Reads a file on this computer. It throws only when it was called off: a fault is a refusal,
 * so a caller has one thing to handle and nothing of the file in an error.
 */

/* A year's brokerage statement fits; so does a phone's worth of photos. */
export const CHAT_LIMITS: Limits = { pages: 40, pictures: 15 };

/* What the file is, by its first bytes. The type a browser gives comes from the name. */
function typeOf(bytes: Uint8Array): "pdf" | "picture" | undefined {
  const start = String.fromCharCode(...bytes.subarray(0, 1024));
  /* A PDF may have a few bytes before its header. */
  if (start.includes("%PDF-")) return "pdf";
  const webp = start.startsWith("RIFF") && start.slice(8, 12) === "WEBP";
  if (start.startsWith("\xff\xd8\xff") || start.startsWith("\x89PNG") || webp) return "picture";
  return undefined;
}

/*
 * A thread from before redaction was on replays its files on every request, so
 * the last few files are kept, by their content.
 */
const KEPT = 20;
const kept = new Map<string, Promise<DocumentRead>>();

const failures = new Set<string>();

/* What failed may have failed for a reason of the moment, so it gets another try when somebody asks anew. */
export function retryFailures(): void {
  for (const key of failures) kept.delete(key);
  failures.clear();
}

const hasFailed = (read: DocumentRead) =>
  ("refused" in read ? [read] : read.pages).some(
    (part) => "refused" in part && part.refused === "failed",
  );

async function read(
  key: string,
  bytes: Uint8Array,
  limits: Limits,
  signal?: AbortSignal,
): Promise<DocumentRead> {
  const type = typeOf(bytes);
  if (!type) return { refused: "type" };
  try {
    const read = await readApart({ bytes, type, limits }, signal);
    if (hasFailed(read)) failures.add(key);
    return read;
  } catch (error) {
    kept.delete(key);
    if (signal?.aborted) throw error;
    /* The class only: the message may quote the document. */
    const name = error instanceof Error ? error.constructor.name : typeof error;
    console.error(`[documents] a file could not be read: ${name}`);
    return { refused: "failed" };
  }
}

export async function readDocument(
  bytes: Uint8Array,
  limits = CHAT_LIMITS,
  signal?: AbortSignal,
): Promise<DocumentRead> {
  const hash = await crypto.subtle.digest("SHA-256", bytes as Uint8Array<ArrayBuffer>);
  signal?.throwIfAborted();
  const key = `${new Uint32Array(hash)} ${JSON.stringify(limits)}`;
  const known = kept.get(key);
  const reading = known ?? read(key, bytes, limits, signal);
  /* Last used, last to go. */
  kept.delete(key);
  kept.set(key, reading);
  if (kept.size > KEPT) kept.delete(kept.keys().next().value!);
  try {
    return await reading;
  } catch (error) {
    /* Called off, by another who had asked before. */
    if (!known || signal?.aborted) throw error;
    return readDocument(bytes, limits, signal);
  }
}
