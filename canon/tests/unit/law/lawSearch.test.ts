import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const dir = mkdtempSync(path.join(tmpdir(), "canon-law-search-test-"));
process.env.CORPUS_DB_PATH = path.join(dir, "corpus.db");
process.env.LAW_DB_DIR = path.join(dir, "law");
const lawDir = process.env.LAW_DB_DIR;

// Imported after the env is set, so both libraries resolve to the temp folder.
const { writeDocument } = await import("../../../src/db/corpusStore.js");
const { lawPayload } = await import("../../../src/law/ingestLaw.js");
const { parseUslmTitle } = await import("../../../src/law/parseUslm.js");
const { parsedRegulations, REG_ENTRY } = await import("./regFixture.js");
const { CA_ENTRY, parsedCalifornia } = await import("./caFixture.js");
const { getBlock, hybridSearchRefDocs } = await import("../../../src/db/corpusSearch.js");
const { readLaw } = await import("../../../src/law/lawRead.js");
const { searchLaw } = await import("../../../src/law/lawSearch.js");

afterAll(() => rmSync(dir, { recursive: true, force: true }));

const FIXTURES = path.join(__dirname, "fixtures");
const fixture = (name: string) => readFileSync(path.join(FIXTURES, name), "utf8");

const SIDECAR = {
  docId: "usc-26-2025",
  title: "Internal Revenue Code (26 U.S.C.)",
  publisher: "OLRC",
  taxYear: 2025,
  sourceUrl: null,
  sha256: "0",
  format: "uslm" as const,
  releasePoint: "119-73",
  published: "2026-01-12",
  files: [],
};

async function installLaw(): Promise<void> {
  const xml = fixture("title.xml").replace("{{PART_I}}", fixture("s469-g.xml"));
  const parsed = parseUslmTitle(xml, SIDECAR.docId);
  const entry = {
    sidecar: SIDECAR,
    sidecarPath: "law.meta.json",
    zipPath: "law.zip",
    zipRelPath: "law.zip",
  };
  await writeDocument(lawPayload(entry, parsed), "law:federal");
  await writeDocument(lawPayload(REG_ENTRY, parsedRegulations()), "law:federal");
  await writeDocument(lawPayload(CA_ENTRY, parsedCalifornia()), "law:CA");
}

describe("a search of the instructions", () => {
  it("never opens the law library", async () => {
    await hybridSearchRefDocs({ query: "passive activity", mode: "fts" });
    await getBlock("usc-26-2025::sec::s469::g-1");
    expect(existsSync(lawDir)).toBe(false);
  });
});

describe("the law without a law file", () => {
  it("says so, names both commands, and creates no file", async () => {
    for (const call of [searchLaw({ query: "passive activity" }), readLaw("469")]) {
      const message = await call.then(String, (err: Error) => err.message);
      expect(message).toContain("npm run corpus -- law fetch");
      expect(message).toContain("npm run corpus -- law sync");
    }
    expect(existsSync(lawDir)).toBe(false);
  });
});

describe("the law with its files", () => {
  it("search the statute only, with the Code citation on each hit", async () => {
    await installLaw();
    const hits = await searchLaw({
      query: "disposes entire interest passive activity",
      mode: "fts",
      section: "469",
    });
    expect(hits.map((hit) => hit.blockId)).toContain("usc-26-2025::sec::s469::g-1");
    expect(hits.find((hit) => hit.blockId.endsWith("::g-1"))).toMatchObject({
      source: "statute",
      citation: "26 U.S.C. § 469(g)(1)",
      headings: [
        "Dispositions of entire interest in passive activity",
        "Fully taxable transaction",
      ],
    });
    expect(await searchLaw({ query: "passive", mode: "fts", section: "1" })).toEqual([]);
    expect(await hybridSearchRefDocs({ query: "passive activity", mode: "fts" })).toEqual([]);
  });

  it("read a subdivision packed into its parent's block", async () => {
    const result = await readLaw("469(g)(1)(A)");
    expect(result).toMatchObject({
      citation: "26 U.S.C. § 469(g)(1)(A)",
      sectionHeading: "§ 469. Passive activity losses and credits limited",
    });
    expect(result?.blocks.map((block) => block.blockId)).toEqual(["usc-26-2025::sec::s469::g-1"]);
  });

  it("read a whole section in statute order, with its subdivisions", async () => {
    const result = await readLaw("§ 469");
    const blocks = result?.blocks.map((block) => block.blockId.split("::").at(-1));
    expect(blocks).toEqual(["g", "g-1", "g-2", "g-3"]);
    expect(result?.subdivisions).toEqual(["26 U.S.C. § 469(g)"]);
  });

  it("search both sources by default, or one by name, and name each hit's source", async () => {
    const both = await searchLaw({ query: "activity", mode: "fts", limit: 25 });
    const sources = (hits: { source: string }[]) => new Set(hits.map((hit) => hit.source));
    expect(sources(both)).toEqual(new Set(["statute", "regulations"]));
    // The sources take turns, statute first, so the larger regulations cannot crowd the statute out.
    const order = both.slice(0, 4).map((hit) => hit.source);
    expect(order).toEqual(["statute", "regulations", "statute", "regulations"]);
    for (const source of ["statute", "regulations"] as const) {
      const one = await searchLaw({ query: "activity", mode: "fts", source });
      expect(sources(one)).toEqual(new Set([source]));
    }
    const reg = await searchLaw({
      query: "more than 500 hours",
      mode: "fts",
      section: "1.469-5T",
    });
    expect(reg[0].citation).toBe("26 CFR § 1.469-5T(a)(1)");
  });

  it("read a regulation by number, citation or block id", async () => {
    for (const citation of [
      "1.469-5T(a)(1)",
      "26 CFR 1.469-5T(a)(1)",
      "cfr-26-2025::sec::s1.469-5t::a-1",
    ]) {
      const result = await readLaw(citation);
      expect(result).toMatchObject({
        source: "regulations",
        citation: "26 CFR § 1.469-5T(a)(1)",
        sectionHeading: "§ 1.469-5T Material participation (temporary).",
      });
      expect(result?.blocks[0].text).toContain("more than 500 hours");
    }
    const qa = await readLaw("1.408A-4, Q&A-1(b)");
    expect(qa).toMatchObject({ citation: "26 CFR § 1.408A-4, Q&A-1(b)" });
    const whole = await readLaw("1.469-5T");
    expect(whole?.subdivisions.slice(0, 2)).toEqual([
      "26 CFR § 1.469-5T(a)",
      "26 CFR § 1.469-5T(b)",
    ]);
  });

  it("search California only when it is named", async () => {
    const query = "resident temporary or transitory purpose";
    const federal = await searchLaw({ query, mode: "fts", limit: 25 });
    expect(federal.map((hit) => hit.source)).not.toContain("california");
    const california = await searchLaw({ query, mode: "fts", source: "california" });
    expect(california[0]).toMatchObject({
      blockId: "ca-rtc-2025::sec::s17014::a",
      citation: "Cal. Rev. & Tax. Code § 17014(a)",
      source: "california",
    });
    const section = await searchLaw({
      query: "resident",
      mode: "fts",
      section: "CA 17014",
    });
    expect(section.every((hit) => hit.source === "california")).toBe(true);
  });

  it("search the law of the jurisdictions named, each source on its own, taking turns", async () => {
    const query = "the";
    const sourcesOf = async (input: object) => {
      const result = await searchLaw({ query, mode: "fts", limit: 25, ...input });
      return result.map((hit) => hit.source);
    };
    expect(new Set(await sourcesOf({ jurisdictions: ["CA"] }))).toEqual(new Set(["california"]));
    expect(new Set(await sourcesOf({ jurisdictions: ["federal"] }))).toEqual(
      new Set(["statute", "regulations"]),
    );
    expect(await sourcesOf({ jurisdictions: ["federal"] })).toEqual(await sourcesOf({}));
    const all = await sourcesOf({ jurisdictions: ["CA", "federal"] });
    expect(all.slice(0, 6)).toEqual([
      "statute",
      "regulations",
      "california",
      "statute",
      "regulations",
      "california",
    ]);
  });

  it("take a source with a list that holds its jurisdiction, and refuse one that does not", async () => {
    const one = await searchLaw({
      query: "resident",
      mode: "fts",
      source: "california",
      jurisdictions: ["federal", "CA"],
    });
    expect(one.every((hit) => hit.source === "california")).toBe(true);
    await expect(
      searchLaw({
        query: "resident",
        source: "california",
        jurisdictions: ["federal"],
      }),
    ).rejects.toThrow(
      'source "california" is CA law, and jurisdictions ["federal"] does not include "CA"',
    );
    await expect(
      searchLaw({ query: "resident", section: "469", jurisdictions: ["CA"] }),
    ).rejects.toThrow(/section "469" is in source "statute", which is federal law/);
  });

  it("refuses an empty or unknown list", async () => {
    await expect(searchLaw({ query: "resident", jurisdictions: [] })).rejects.toThrow(
      /Name at least one jurisdiction/,
    );
    await expect(searchLaw({ query: "resident", jurisdictions: ["NY" as never] })).rejects.toThrow(
      /Unknown jurisdiction "NY"/,
    );
  });

  it("read a California citation, and keep a bare number the Code's", async () => {
    const resident = await readLaw("CA 17014(a)(1)");
    expect(resident).toMatchObject({
      source: "california",
      citation: "Cal. Rev. & Tax. Code § 17014(a)(1)",
    });
    expect(resident?.blocks.map((block) => block.blockId)).toEqual(["ca-rtc-2025::sec::s17014::a"]);
    expect(await readLaw("17014")).toBeNull();
  });

  it("read every version of a California number, each block naming its version", async () => {
    const result = await readLaw("R&TC 17552.3");
    const blocks = result?.blocks ?? [];
    expect(blocks.map((block) => block.blockId.split("::")[2])).toEqual(
      expect.arrayContaining(["s17552.3", "s17552.3-v2"]),
    );
    expect(blocks.at(-1)?.headings[0]).toMatch(/^Version 2 of 2: Added by Stats\. 2002, Ch\. 35/);
  });

  it("read null for a citation the Code does not hold, and refuse words that are no citation", async () => {
    expect(await readLaw("469(z)")).toBeNull();
    await expect(readLaw("not a citation")).rejects.toThrow("is not a citation of the law library");
  });
});
