/* The Reference Library opens on one list of documents, and typing filters it. */
import { $, expect } from "@wdio/globals";
import { invoke, openApp, openScreen, screenshot } from "../support/app.ts";

describe("the Reference Library", () => {
  before(openApp);

  it("lists the documents and filters them by title", async function () {
    const status = await invoke<{ corpusDocCount: number }>("corpus_status");
    if (status.corpusDocCount === 0) return this.skip();

    await openScreen("Reference Library");
    const search = await $("input[placeholder*='find a document']");
    await search.waitForDisplayed();
    await search.setValue("Form 540 2EZ");
    await expect($("button*=Form 540 2EZ")).toBeDisplayed();
    await screenshot("library-filtered");
    await search.clearValue();
  });
});
