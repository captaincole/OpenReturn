import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useMainLibrary } from "../../scripts/corpus/mainLibrary";
import { corpusDbPath, lawDbDir } from "../../src/db/libsql";

/* A main checkout with a library, and a worktree inside it with none. */
describe("a reading command in a worktree", () => {
  const before = { ...process.env };
  let main = "";
  let worktree = "";

  const addFile = (path: string) => {
    mkdirSync(join(path, ".."), { recursive: true });
    writeFileSync(path, "");
  };

  beforeEach(() => {
    main = mkdtempSync(join(tmpdir(), "main-library-"));
    worktree = join(main, ".claude/worktrees/some-branch");
    mkdirSync(worktree, { recursive: true });
    process.env.CORPUS_DB_PATH = join(worktree, "canon/.data/corpus.db");
    process.env.LAW_DB_DIR = join(worktree, "canon/.data/law");
  });

  afterEach(() => {
    process.env = { ...before };
    rmSync(main, { recursive: true, force: true });
  });

  it("uses the main checkout's files", () => {
    addFile(join(main, "canon/.data/corpus.db"));
    addFile(join(main, "canon/.data/law/ca.db"));
    useMainLibrary(worktree);
    expect(corpusDbPath()).toBe(join(main, "canon/.data/corpus.db"));
    expect(lawDbDir()).toBe(join(main, "canon/.data/law"));
  });

  it("keeps its own files when it has them", () => {
    addFile(join(main, "canon/.data/corpus.db"));
    addFile(join(worktree, "canon/.data/corpus.db"));
    useMainLibrary(worktree);
    expect(corpusDbPath()).toBe(join(worktree, "canon/.data/corpus.db"));
  });

  it("changes nothing when no checkout has a library", () => {
    useMainLibrary(worktree);
    expect(corpusDbPath()).toBe(join(worktree, "canon/.data/corpus.db"));
    expect(lawDbDir()).toBe(join(worktree, "canon/.data/law"));
  });
});
