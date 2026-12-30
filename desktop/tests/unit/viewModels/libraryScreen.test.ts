/*
 * The Reference Library without a window. The files answer when the test says so, and what is
 * read late is found under its own document, tab or search.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Loaded } from "../../../src/core/state/loaded";
import { StateCell } from "../../../src/core/state/readable";
import type { StatuteCoverageData } from "../../../src/core/statuteCoverage";
import generatedCoverage from "../../../src/data/statute-coverage.json";
import type { CorpusLibrary, DesktopKernel, LibraryDocument } from "../../../src/kernel/types";
import { libraryRows, type LibraryRows } from "../../../src/viewModels/libraryRows";
import { libraryScreen } from "../../../src/viewModels/libraryScreen";
import { createNavigation, type Navigation } from "../../../src/viewModels/navigation";
import { openTestApp, type TestApp } from "../support/appModel";

const found: Array<{ query: string; end(...texts: string[]): void }> = [];
vi.mock("../../../src/canonHost/librarySearch", () => ({
  searchLibrary: ({ query }: { query: string }) =>
    new Promise((resolve) => {
      const hit = (text: string) => ({ blockId: `irs-1::sec::a::${text}`, citation: "p. 1", text });
      found.push({ query, end: (...texts) => resolve(texts.map(hit)) });
    }),
}));

interface Request {
  what: string;
  end(answer: unknown): void;
  fail(reason: string): void;
}

const documentOf = (docId: string, title: string, publisher = "IRS") =>
  ({
    docId,
    title,
    publisher,
    format: "pdf",
    hasSourceBlob: true,
    totalPages: 2,
  }) as LibraryDocument;
const W2 = documentOf("irs-w2", "Instructions for Form W-2");
const BOOKLET = documentOf("ftb-540", "Form 540 Booklet", "FTB");
const CODE = {
  ...documentOf("usc-26", "Internal Revenue Code"),
  format: "uslm",
} as LibraryDocument;

const titles = ({ forms, publications }: LibraryRows) =>
  [...forms, ...publications].map(({ title }) => title);

let app: TestApp;
let nav: Navigation;
let requests: Request[];

beforeEach(async () => {
  app = await openTestApp();
  nav = createNavigation();
  requests = [];
  found.length = 0;
  const waits = (what: string) =>
    new Promise<never>((resolve, reject) => {
      requests.push({
        what,
        end: resolve as (answer: unknown) => void,
        fail: (reason) => reject(new Error(reason)),
      });
    });
  const corpus: Partial<DesktopKernel["corpus"]> = {
    listDocuments: async (library: CorpusLibrary = "corpus") => {
      if (library === "law:CA") throw new Error("Library database not found: law:CA");
      return library === "corpus" ? [W2, BOOKLET] : [CODE];
    },
    query: async () => [{ doc_id: "usc-26", sections: 2394 }],
    getSections: (docId) => waits(`sections of ${docId}`),
    getBlocks: (docId, sectionId) => waits(`text of ${docId} ${sectionId}`),
    getSource: (docId) => waits(`file of ${docId}`),
  };
  Object.assign(app.model.kernel.corpus, corpus);
});

async function open() {
  const { state, actions } = libraryScreen(app.model, nav);
  state.subscribe(() => {});
  actions.openTab("forms");
  await vi.waitFor(() => expect(state.get().rows.publications).toHaveLength(2));
  return { state, actions };
}

const request = async (what: string) => {
  await vi.waitFor(() => expect(requests.map((one) => one.what)).toContain(what));
  return requests.splice(
    requests.findIndex((one) => one.what === what),
    1,
  )[0];
};
const section = (sectionId: string) => ({ sectionId, heading: sectionId });
const text = (words: string) => [{ blockId: words, text: words }];

describe("the Reference Library", () => {
  it("opens on the form graph, also after the person was on another tab", async () => {
    expect(libraryScreen(app.model, nav).state.get().tab).toBe("graph");
    const { state } = await open();
    expect(state.get().tab).toBe("forms");
    nav.goTo("library");
    expect(state.get().tab).toBe("graph");
  });

  it("lists the documents whose title has what is typed", async () => {
    const { state, actions } = await open();
    actions.write("booklet");
    expect(titles(state.get().rows)).toEqual([BOOKLET.title]);
    actions.write("");
    actions.filterBy("federal");
    expect(titles(state.get().rows)).toEqual([W2.title]);
  });

  it("gives a form one row, with its printed form before its instructions", () => {
    const rows = libraryRows(
      [
        documentOf(
          "irs-8959-inst-2025",
          "2025 Instructions for Form 8959 — Additional Medicare Tax",
        ),
        documentOf("irs-8959-face-2025", "2025 Form 8959 (form face) — Additional Medicare Tax"),
        documentOf("irs-709-inst-2025", "2025 Instructions for Form 709"),
        documentOf("ca-540-2ez-booklet-2025", "2025 Form 540 2EZ Booklet", "FTB"),
        documentOf("irs-pub-915-2025", "Publication 915 (2025)"),
      ],
      "",
    );
    expect(
      rows.forms.map(({ title, parts }) => [title, ...parts.map(({ label }) => label)]),
    ).toEqual([
      ["2025 Form 8959 — Additional Medicare Tax", "Form", "Instructions"],
      ["2025 Instructions for Form 709", "Instructions"],
      ["2025 Form 540 2EZ Booklet", "Instructions"],
    ]);
    expect(rows.publications.map(({ title }) => title)).toEqual(["Publication 915 (2025)"]);
  });

  it("counts the sections of each book of the law", async () => {
    const { state, actions } = await open();
    actions.openTab("law");
    await vi.waitFor(() => expect(state.get().sectionCounts).toEqual({ "usc-26": 2394 }));
    expect(state.get()).toMatchObject({ books: [CODE], filter: "federal" });
  });

  it("shows the text of the open document, and not of the one that was open before", async () => {
    const { state, actions } = await open();
    actions.openDocument(W2);
    const late = await request("sections of irs-w2");
    actions.closeDocument();
    actions.openDocument(BOOKLET);
    (await request("sections of ftb-540")).end([section("line-1"), section("line-2")]);
    late.end([section("box-1")]);
    (await request("text of ftb-540 line-1")).end(text("Your name"));
    await vi.waitFor(() => expect(state.get().open?.blocks).toEqual(text("Your name")));
    expect(state.get().open).toMatchObject({ document: BOOKLET, openSectionId: "line-1" });
    expect(requests).toEqual([]);

    actions.openSection("line-2");
    expect(state.get().open?.blocks).toBeNull();
    (await request("text of ftb-540 line-2")).end(text("Your address"));
    await vi.waitFor(() => expect(state.get().open?.blocks).toEqual(text("Your address")));
  });

  it("shows the PDF of the open document only, and why it cannot be shown", async () => {
    const { state, actions } = await open();
    actions.openDocument(W2);
    actions.togglePdf();
    const late = await request("file of irs-w2");
    actions.closeDocument();
    actions.openDocument(BOOKLET);
    late.end({ format: "pdf", bytes: new Uint8Array([1]) });
    await vi.waitFor(() => expect(state.get().open?.pdf).toBeNull());
    actions.togglePdf();
    (await request("file of ftb-540")).fail("the file is damaged");
    await vi.waitFor(() => expect(state.get().open?.problem).toBe("the file is damaged"));
  });

  it("shows the passages of the last search, whatever order they come in", async () => {
    const { state, actions } = await open();
    actions.write("first words");
    actions.search();
    expect(state.get()).toMatchObject({ searching: true, hits: null });
    actions.write("second words");
    expect(state.get().searching).toBe(false);
    actions.search();
    expect(found.map(({ query }) => query)).toEqual(["first words", "second words"]);
    found[1].end("second");
    await vi.waitFor(() => expect(state.get().hits?.map((hit) => hit.text)).toEqual(["second"]));
    found[0].end("first");
    await Promise.resolve();
    expect(state.get().hits?.map((hit) => hit.text)).toEqual(["second"]);
    actions.closeSearch();
    expect(state.get()).toMatchObject({ hits: null, rows: { forms: [], publications: [] } });
  });

  it("opens the law at a typed citation, and keeps the search of one tab out of another", async () => {
    const { state, actions } = await open();
    actions.write("469(g)");
    actions.search();
    expect(nav.law.get().place).toBeNull();
    actions.openTab("law");
    await vi.waitFor(() => expect(state.get().books).toEqual([CODE]));
    expect(state.get()).toMatchObject({ hits: null, searching: false });
    actions.search();
    expect(nav.law.get().place).toEqual({ kind: "section", citation: "469(g)" });
    actions.backFromLaw();
    actions.filterBy("CA");
    await vi.waitFor(() => expect(state.get().problem).toContain("law:CA"));
    actions.write("17041");
    actions.search();
    expect(nav.law.get().place).toEqual({ kind: "section", citation: "CA 17041" });
  });

  it("keeps the open document behind the form graph", async () => {
    const { state, actions } = await open();
    actions.openDocument(W2);
    actions.openTab("graph");
    actions.openTab("forms");
    expect(state.get().open?.document).toEqual(W2);
    actions.openTab("law");
    expect(state.get().open).toBeNull();
  });

  it("lists formally verified statutes for the active law jurisdiction and opens them", async () => {
    const coverageCell = new StateCell<Loaded<StatuteCoverageData>>({
      value: generatedCoverage as StatuteCoverageData,
      problem: null,
    });
    app.model.library.statuteCoverage = () => coverageCell;

    const { state, actions } = await open();
    actions.openTab("law");
    expect(state.get().verifiedSections.map((section) => section.citation)).toEqual([
      "24",
      "164",
      "199A",
    ]);

    actions.openLaw("164");
    expect(nav.law.get().place).toEqual({ kind: "section", citation: "164" });
    actions.backFromLaw();

    actions.filterBy("CA");
    expect(state.get().verifiedSections).toEqual([]);
  });
});
