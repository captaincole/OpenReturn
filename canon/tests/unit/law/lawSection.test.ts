import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dir = mkdtempSync(path.join(tmpdir(), "canon-law-section-test-"));
process.env.CORPUS_DB_PATH = path.join(dir, "corpus.db");
process.env.LAW_DB_DIR = path.join(dir, "law");
const lawDir = process.env.LAW_DB_DIR;

// Imported after the env is set, so both libraries resolve to the temp folder.
const { writeDocument } = await import("../../../src/db/corpusStore.js");
const { lawPayload } = await import("../../../src/law/ingestLaw.js");
const { parseUslmTitle } = await import("../../../src/law/parseUslm.js");
const { parsedRegulations, REG_ENTRY } = await import("./regFixture.js");
const { CA_ENTRY, parsedCalifornia } = await import("./caFixture.js");
const { readLawSection } = await import("../../../src/law/lawSection.js");
const { readLawToc } = await import("../../../src/law/lawToc.js");

afterAll(() => rmSync(dir, { recursive: true, force: true }));

const FIXTURES = path.join(__dirname, "fixtures");
const fixture = (name: string) => readFileSync(path.join(FIXTURES, name), "utf8");

const SIDECAR = {
  docId: "usc-26-2025",
  title: "Internal Revenue Code (26 U.S.C.), through Public Law 119-73",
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
  const sections = ["s469-g.xml", "s139H.xml"].map(fixture).join("\n");
  const parsed = parseUslmTitle(
    fixture("title.xml").replace("{{PART_I}}", sections),
    "usc-26-2025",
  );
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

describe("the law reader without a law file", () => {
  it("finds nothing, and creates no file", async () => {
    expect(await readLawSection("469")).toBeNull();
    expect(await readLawToc("statute")).toBeNull();
    expect(await readLawToc("statute", "sta")).toBeNull();
    expect(existsSync(lawDir)).toBe(false);
  });
});

describe("a section of the law", () => {
  beforeAll(installLaw);

  it("return a whole section in statute order, with the levels above it", async () => {
    const page = await readLawSection("469");
    expect(page).toMatchObject({
      source: "statute",
      section: {
        number: "469",
        citation: "26 U.S.C. § 469",
        heading: "Passive activity losses and credits limited",
        breadcrumbs: [
          { node: "sta", heading: "Subtitle A—Income Taxes" },
          { node: "sta-ch1", heading: "CHAPTER 1—NORMAL TAXES AND SURTAXES" },
          { node: "sta-ch1-scha", heading: "Subchapter A—Determination of Tax Liability" },
          { node: "sta-ch1-scha-pti", heading: "PART I—TAX ON INDIVIDUALS" },
        ],
      },
      release: { title: SIDECAR.title, published: "2026-01-12" },
    });
    const blocks = page?.blocks as { blockId: string; path: string[]; citation: string }[];
    expect(blocks.map((block) => block.blockId.split("::").at(-1))).toEqual([
      "g",
      "g-1",
      "g-2",
      "g-3",
    ]);
    expect(blocks[1]).toMatchObject({ path: ["g", "1"], citation: "26 U.S.C. § 469(g)(1)" });
    expect(Object.keys(blocks[1]).sort()).toEqual(["blockId", "citation", "path", "text"]);
  });

  it("find a section with a letter in its number, in either case", async () => {
    for (const section of ["139H", "139h"]) {
      const page = await readLawSection(section);
      expect(page).toMatchObject({ section: { number: "139H", citation: "26 U.S.C. § 139H" } });
    }
  });

  it("return a regulation section, told from a Code section by its dot", async () => {
    for (const section of ["1.469-5T", "1.469-5t"]) {
      const page = await readLawSection(section);
      expect(page).toMatchObject({
        source: "regulations",
        section: {
          number: "1.469-5T",
          citation: "26 CFR § 1.469-5T",
          heading: "Material participation (temporary).",
          breadcrumbs: [
            { node: "pt1", heading: "PART 1—INCOME TAXES" },
            { node: expect.stringMatching(/^pt1-sg/), heading: "Test Group" },
          ],
        },
        release: { title: REG_ENTRY.sidecar.title, published: null },
      });
      const blocks = page?.blocks as { blockId: string; citation: string }[];
      expect(blocks[1]).toMatchObject({
        blockId: "cfr-26-2025::sec::s1.469-5t::a-1",
        citation: "26 CFR § 1.469-5T(a)(1)",
      });
    }
  });

  it("return a California section by its page name, and every version of a number", async () => {
    const page = await readLawSection("CA-17014");
    expect(page).toMatchObject({
      source: "california",
      section: {
        number: "17014",
        citation: "Cal. Rev. & Tax. Code § 17014",
        breadcrumbs: [
          { node: "div2", heading: "DIVISION 2. OTHER TAXES" },
          { node: "div2-pt10", heading: "PART 10. PERSONAL INCOME TAX" },
          { node: "div2-pt10-ch1", heading: "CHAPTER 1. General Provisions and Definitions" },
        ],
      },
      versions: [],
    });
    const versions = await readLawSection("CA-17552.3");
    expect(versions?.versions).toEqual([
      expect.objectContaining({ version: 1, firstBlockId: "ca-rtc-2025::sec::s17552.3::a" }),
      expect.objectContaining({ version: 2, firstBlockId: "ca-rtc-2025::sec::s17552.3-v2::a" }),
    ]);
    expect(await readLawSection("17552.3")).toBeNull();
  });

  it("is null for a section the library does not hold", async () => {
    for (const section of ["9999", "469(g)", "not-a-section", "1.469-99", "1.469-5T(a)"])
      expect(await readLawSection(section)).toBeNull();
  });
});

describe("the contents of the law", () => {
  it("returns the top level of the statute, with no node and no levels above", async () => {
    const contents = await readLawToc("statute");
    expect(contents).toEqual({
      source: "statute",
      docId: "usc-26-2025",
      release: { title: SIDECAR.title, published: "2026-01-12" },
      node: null,
      ancestors: [],
      children: [{ kind: "group", node: "sta", heading: "Subtitle A—Income Taxes" }],
    });
  });

  it("returns one level: its heading, the levels above it, and its sections in order", async () => {
    const contents = await readLawToc("statute", "sta-ch1-scha-pti");
    expect(contents).toMatchObject({
      node: { node: "sta-ch1-scha-pti", heading: "PART I—TAX ON INDIVIDUALS" },
      ancestors: [
        { node: "sta", heading: "Subtitle A—Income Taxes" },
        { node: "sta-ch1", heading: "CHAPTER 1—NORMAL TAXES AND SURTAXES" },
        { node: "sta-ch1-scha", heading: "Subchapter A—Determination of Tax Liability" },
      ],
      children: [
        {
          kind: "section",
          number: "469",
          citation: "26 U.S.C. § 469",
          heading: "Passive activity losses and credits limited",
        },
        { kind: "section", number: "139H", citation: "26 U.S.C. § 139H" },
      ],
    });
  });

  it("walks the regulations from a part to a subject group to its sections", async () => {
    const top = await readLawToc("regulations");
    expect(top).toMatchObject({
      source: "regulations",
      docId: "cfr-26-2025",
      node: null,
      children: [{ kind: "group", node: "pt1", heading: "PART 1—INCOME TAXES" }],
    });
    const part = await readLawToc("regulations", "pt1");
    const children = part?.children as { kind: string; node: string; heading: string }[];
    const group = children.find((child) => child.heading === "Test Group");
    expect(group).toMatchObject({ kind: "group", node: expect.stringMatching(/^pt1-sg/) });
    const contents = await readLawToc("regulations", group?.node);
    expect(contents).toMatchObject({
      node: { node: group?.node, heading: "Test Group" },
      ancestors: [{ node: "pt1", heading: "PART 1—INCOME TAXES" }],
      children: [
        {
          kind: "section",
          number: "1.469-5T",
          citation: "26 CFR § 1.469-5T",
          heading: "Material participation (temporary).",
        },
        { kind: "section", number: "1.408A-4", citation: "26 CFR § 1.408A-4" },
      ],
    });
  });

  it("walks California's code from its division to an article, each version a row", async () => {
    const top = await readLawToc("california");
    expect(top).toMatchObject({
      source: "california",
      docId: "ca-rtc-2025",
      children: [{ kind: "group", node: "div2", heading: "DIVISION 2. OTHER TAXES" }],
    });
    const chapter = await readLawToc("california", "div2-pt10-ch6");
    expect(chapter?.children).toEqual([
      expect.objectContaining({ kind: "section", number: "17552.3", version: 1 }),
      expect.objectContaining({ kind: "section", number: "17552.3", version: 2 }),
    ]);
  });

  it("is null for an unknown node, or a section", async () => {
    expect(await readLawToc("statute", "stz")).toBeNull();
    expect(await readLawToc("statute", "s469")).toBeNull();
    expect(await readLawToc("regulations", "sta")).toBeNull();
  });
});
