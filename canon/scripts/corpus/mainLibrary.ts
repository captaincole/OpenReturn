import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { lawFileName } from "../../src/db/libraryNames";
import { corpusDbPath, lawDbDir } from "../../src/db/libsql";
import { ALL_JURISDICTIONS } from "../../src/jurisdiction";
import type { Command } from "../lib/cli";

/*
 * A git worktree (.claude/worktrees/<name>) has no canon/.data of its own. A command that
 * only reads then uses the library of the checkout that holds the worktree, as the desktop
 * app does. A command that writes never does: it works on its own checkout's files.
 */

const REPO_ROOT = resolve(__dirname, "../../..");
const CORPUS_FILE = "canon/.data/corpus.db";
const LAW_FOLDER = "canon/.data/law";

const hasLawFile = (folder: string): boolean =>
  ALL_JURISDICTIONS.some((jurisdiction) => existsSync(join(folder, lawFileName(jurisdiction))));

/** The nearest folder above `start` that holds the path, joined with it; null when none does. */
export function findAbove(
  start: string,
  path: string,
  holds: (candidate: string) => boolean = existsSync,
): string | null {
  for (let folder = start; ; folder = dirname(folder)) {
    const candidate = join(folder, path);
    if (holds(candidate)) return candidate;
    if (dirname(folder) === folder) return null;
  }
}

/** Points CORPUS_DB_PATH and LAW_DB_DIR at the main checkout's files, each only when its own are missing. */
export function useMainLibrary(start: string = REPO_ROOT): void {
  const corpus = existsSync(corpusDbPath()) ? null : findAbove(start, CORPUS_FILE);
  if (corpus) process.env.CORPUS_DB_PATH = corpus;
  const law = hasLawFile(lawDbDir()) ? null : findAbove(start, LAW_FOLDER, hasLawFile);
  if (law) process.env.LAW_DB_DIR = law;
}

/** A command that only reads the library. */
export const reads = (command: Command): Command => ({
  ...command,
  run: (argv) => {
    useMainLibrary();
    return command.run(argv);
  },
});
