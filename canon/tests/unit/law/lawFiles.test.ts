import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

/*
 * One law file per jurisdiction: a document goes to the file of its
 * jurisdiction, and a search or read of a jurisdiction whose file is missing
 * answers not installed and creates no file.
 */

const dir = mkdtempSync(path.join(tmpdir(), "canon-law-files-test-"));
process.env.CORPUS_DB_PATH = path.join(dir, "corpus.db");
process.env.LAW_DB_DIR = path.join(dir, "law");
// No embedding server: ingest fails soft and keeps the rows.
process.env.EMBEDDINGS_MODEL_URL = "http://127.0.0.1:9";

// Imported after the env is set, so every library resolves to the temp folder.
const { listDocuments, writeDocument } = await import("../../../src/db/corpusStore.js");
const { libraryDbPath } = await import("../../../src/db/libsql.js");
const { ingestLaw, lawPayload } = await import("../../../src/law/ingestLaw.js");
const { parseUslmTitle } = await import("../../../src/law/parseUslm.js");
const { writeZip } = await import("../../../src/law/zipWrite.js");
const { sha256 } = await import("../../../src/refdocs/fetchSource.js");
const { CA_ENTRY, caFixtureFiles } = await import("./caFixture.js");
const { readLaw } = await import("../../../src/law/lawRead.js");
const { lawCoverage, searchLaw, sourcesToSearch } = await import("../../../src/law/lawSearch.js");

afterAll(() => rmSync(dir, { recursive: true, force: true }));

const FIXTURES = path.join(__dirname, "fixtures");
const fixture = (name: string) => readFileSync(path.join(FIXTURES, name), "utf8");
const federalFile = () => libraryDbPath("law:federal");
const caFile = () => libraryDbPath("law:CA");

async function installFederal(): Promise<void> {
  const xml = fixture("title.xml").replace("{{PART_I}}", fixture("s469-g.xml"));
  const sidecar = {
    ...CA_ENTRY.sidecar,
    docId: "usc-26-2025",
    title: "Internal Revenue Code (26 U.S.C.)",
    publisher: "OLRC",
    format: "uslm" as const,
  };
  const entry = { ...CA_ENTRY, sidecar };
  await writeDocument(lawPayload(entry, parseUslmTitle(xml, sidecar.docId)), "law:federal");
}

describe("law files with only the federal file installed", () => {
  it("say that California's is not installed, and create no California file", async () => {
    await installFederal();
    await expect(searchLaw({ query: "resident", jurisdictions: ["CA"] })).rejects.toThrow(
      "npm run corpus -- law fetch --jurisdiction CA",
    );
    await expect(readLaw("CA 17014(a)")).rejects.toThrow("is not installed");
    expect(existsSync(caFile())).toBe(false);
  });

  it("search the installed jurisdictions and name the missing one", async () => {
    const jurisdictions = ["federal", "CA"] as const;
    const coverage = await lawCoverage(sourcesToSearch({ jurisdictions }));
    expect(coverage).toEqual({ installed: ["federal"], missing: ["CA"] });
    const hits = await searchLaw({ query: "passive activity", mode: "fts", jurisdictions });
    expect(new Set(hits.map((hit) => hit.source))).toEqual(new Set(["statute"]));
    expect(existsSync(caFile())).toBe(false);
  });
});

describe("law sync", () => {
  it("writes a jurisdiction's document to its own file", async () => {
    const zip = writeZip(caFixtureFiles());
    const zipPath = path.join(dir, "ca-law.zip");
    writeFileSync(zipPath, zip);
    const entry = {
      ...CA_ENTRY,
      sidecar: { ...CA_ENTRY.sidecar, sha256: sha256(zip) },
      zipPath,
      zipRelPath: "ca-law.zip",
    };
    const result = await ingestLaw(entry);
    expect(result.blocks).toBeGreaterThan(0);
    expect((await listDocuments("law:CA")).map((doc) => doc.docId)).toEqual(["ca-rtc-2025"]);
    expect((await listDocuments("law:federal")).map((doc) => doc.docId)).toEqual(["usc-26-2025"]);
    expect(existsSync(federalFile()) && existsSync(caFile())).toBe(true);
    expect(await readLaw("CA 17014(a)")).toMatchObject({ source: "california" });
  });
});
