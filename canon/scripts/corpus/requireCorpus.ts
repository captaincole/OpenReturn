import { existsSync } from "node:fs";
import { corpusDbPath, getCorpusDb } from "../../src/db/libsql";

async function countDocuments(): Promise<number> {
  try {
    const result = await getCorpusDb().execute("SELECT count(*) AS total FROM ref_documents");
    return Number(result.rows[0]?.total ?? 0);
  } catch {
    return 0; // no ref_documents table: an empty file
  }
}

/* A read on an empty corpus prints nothing, which looks like "no such section". Stop instead. */
export async function requireCorpus(): Promise<void> {
  const path = corpusDbPath();
  if (existsSync(path) && (await countDocuments()) > 0) return;
  throw new Error(
    `${path} has no documents. In the main checkout, run \`npm run corpus -- fetch\` for the ` +
      "prebuilt library. A worktree reads the main checkout's.",
  );
}
