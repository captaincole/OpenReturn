/*
 * The smallest proof that a test can drive the real window: the page loads, a click
 * moves to another screen, a test can call a Rust command, and a screenshot is saved.
 */
import { $, expect } from "@wdio/globals";
import { invoke, openApp, openScreen, screenshot } from "../support/app.ts";

describe("the desktop window", () => {
  before(openApp);

  it("leads from the sidebar to Documents", async () => {
    await openScreen("Documents");
    await expect($("button*=Add a folder")).toBeDisplayed();
    await screenshot("documents");
  });

  it("lets a test call a command of the Rust kernel", async () => {
    const status = await invoke<{ corpusExists: boolean }>("corpus_status");
    expect(typeof status.corpusExists).toBe("boolean");
  });
});
