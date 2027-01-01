/*
 * Documents and a return in the real window, with no model: a file that the app has read waits in
 * Documents, Cade's own tools find it and add it, and the return then has it.
 */
import { $, browser, expect } from "@wdio/globals";
import {
  invoke,
  openApp,
  openNewSampleReturn,
  openScreen,
  reloadApp,
  screenshot,
  switchUser,
} from "../support/app.ts";

const FILE = "brokerage-interest.pdf";

/* The app's own code in the page: puts a file with its reading in the demo user's Documents. */
const putInDocuments = (filename: string) =>
  browser.executeAsync((name: string, done: (id: string) => void) => {
    void (async () => {
      const [shelfPath, kernelPath] = ["/src/core/documentShelf.ts", "/src/kernel/tauriKernel.ts"];
      const { DocumentShelf } = await import(shelfPath);
      const { createTauriKernel } = await import(kernelPath);
      const shelf = new DocumentShelf(createTauriKernel());
      const bytes = new TextEncoder().encode(name);
      const { document } = await shelf.addFile({ profile: "demo", filename: name, bytes });
      const input = {
        year: 2025,
        payer: { name: "Wealthfront", tin: "" },
        box1: 700,
        sourceNote: "",
      };
      await shelf.replaceReadings(document.id, [
        {
          label: "1099-INT",
          issuer: "Wealthfront",
          taxYear: 2025,
          problem: null,
          input,
          toolName: "ingest-1099-int",
        },
      ]);
      done(document.id);
    })().catch((err: unknown) => done(`failed: ${String(err)}`));
  }, filename);

/* One call of Cade's tool, as his turn makes it. */
const callTool = (tool: string, input: object, filingId: string) =>
  browser.executeAsync(
    (name: string, given: object, id: string, done: (result: unknown) => void) => {
      void (async () => {
        const paths = ["documentShelf", "documentTools", "filingStore"];
        const [shelves, tools, stores] = await Promise.all(
          paths.map((path) => import(`/src/core/${path}.ts`)),
        );
        const kernelPath = "/src/kernel/tauriKernel.ts";
        const { createTauriKernel } = await import(kernelPath);
        const kernel = createTauriKernel();
        const store = new stores.FilingStore(kernel);
        const cade = tools.documentTools(store, new shelves.DocumentShelf(kernel));
        const found = cade.tools.find((one: { name: string }) => one.name === name);
        const userId = await store.owner(id);
        done(await found.execute(given, { filingId: id, taxYear: 2025, userId }));
      })().catch((err: unknown) => done({ failed: String(err) }));
    },
    tool,
    input,
    filingId,
  );

describe("Documents and a return", () => {
  let filing = "";
  let documentId = "";

  before(async () => {
    await openApp();
    filing = await openNewSampleReturn();
    documentId = await putInDocuments(FILE);
    await reloadApp();
    await switchUser("Alex Morales");
  });
  after(async () => {
    await invoke("db_execute", {
      sql: "DELETE FROM shelf_documents WHERE id = ?",
      params: [documentId],
    });
    await reloadApp();
  });

  it("shows the file, and the return that does not have it", async () => {
    await openScreen("Documents");
    await expect($(`main*=Returns that do not have a file`)).toBeDisplayed();
    await expect($("main")).toHaveText(expect.stringContaining(FILE));
    await screenshot("documents-not-in-a-return");
    await $("nav").$("button*=Summary").click();
    await $("button=Ask Cade to add it").waitForDisplayed();
    await screenshot("summary-documents-to-add");
  });

  it("is added by Cade's tools, and then waits no more", async () => {
    const listed = JSON.stringify(await callTool("list-documents", {}, filing));
    expect(listed).toContain("can be added");
    const added = await callTool("add-documents", { documentIds: [documentId] }, filing);
    expect(added).toMatchObject({ added: [{ file: FILE }], notAdded: [] });
    await reloadApp();
    await switchUser("Alex Morales");
    await $("nav").$("button*=Summary").click();
    await $("button*=Continue with Cade").waitForDisplayed();
    await expect($("button=Ask Cade to add it")).not.toBeDisplayed();
  });
});
