import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { setStoredFiguresSha, storedFiguresSha } from "../../db/corpusStore";
import { figuresPathOf } from "./figureFile";

/*
 * A document's blocks come from its source file and its figures file. The
 * sidecar's sha256 covers only the source file, so corpus.db also records
 * the sha256 of the figures file each document was ingested with.
 */

/* The sha256 of the figures file next to `sourcePath`; "" when there is none. */
export async function figuresShaOnDisk(sourcePath: string): Promise<string> {
  try {
    const bytes = await readFile(figuresPathOf(sourcePath));
    return createHash("sha256").update(bytes).digest("hex");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return "";
    throw err;
  }
}

/* True when the figures file differs from the one the document was ingested with. */
export async function figuresChanged(docId: string, sourcePath: string): Promise<boolean> {
  const ingestedWith = (await storedFiguresSha(docId)) ?? "";
  return ingestedWith !== (await figuresShaOnDisk(sourcePath));
}

export async function recordFiguresSha(docId: string, sourcePath: string): Promise<void> {
  await setStoredFiguresSha(docId, await figuresShaOnDisk(sourcePath));
}
