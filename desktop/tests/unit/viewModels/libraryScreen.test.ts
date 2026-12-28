/*
 * The Reference Library without a window. The files answer when the test says so, and what is
 * read late is found under its own document, tab or search.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CorpusLibrary, DesktopKernel, LibraryDocument } from "../../../src/kernel/types";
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
    getSections: (docId) => waits(`sections of ${docId}`),
    getBlocks: (docId, sectionId) => waits(`text of ${docId} ${sectionId}`),
    getSource: (docId) => waits(`file of ${docId}`),
  };
  Object.assign(app.model.kernel.corpus, corpus);
});

async function open() {
  const { state, actions } = libraryScreen(app.model, nav);
  state.subscribe(() => {});
  actions.openTab("corpus");
  await vi.waitFor(() => expect(state.get().total).toBe(2));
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
    expect(state.get().tab).toBe("corpus");
    nav.goTo("library");
    expect(state.get().tab).toBe("graph");
  });

  it("lists the documents whose title has what is typed", async () => {
    const { state, actions } = await open();
    actions.write("booklet");
    expect(state.get().documents).toEqual([BOOKLET]);
    actions.write("");
    actions.filterBy("federal");
    expect(state.get()).toMatchObject({ documents: [W2], total: 2 });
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
    expect(state.get()).toMatchObject({ hits: null, documents: [] });
  });

  it("opens the law at a typed citation, and keeps the search of one tab out of another", async () => {
    const { state, actions } = await open();
    actions.write("469(g)");
    actions.search();
    expect(nav.law.get().place).toBeNull();
    actions.openTab("law:federal");
    await vi.waitFor(() => expect(state.get().documents).toEqual([CODE]));
    expect(state.get()).toMatchObject({ hits: null, searching: false });
    actions.search();
    expect(nav.law.get().place).toEqual({ kind: "section", citation: "469(g)" });
    actions.backFromLaw();
    actions.openTab("law:CA");
    await vi.waitFor(() => expect(state.get().problem).toContain("law:CA"));
    actions.write("17041");
    actions.search();
    expect(nav.law.get().place).toEqual({ kind: "section", citation: "CA 17041" });
  });

  it("keeps the open document behind the form graph", async () => {
    const { state, actions } = await open();
    actions.openDocument(W2);
    actions.openTab("graph");
    actions.openTab("corpus");
    expect(state.get().open?.document).toEqual(W2);
    actions.openTab("law:federal");
    expect(state.get().open).toBeNull();
  });
});
