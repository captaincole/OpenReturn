/*
 * Analyze a Return in the real window, with no model: the published returns are on the screen,
 * and the page can open each one. Reading them needs a model.
 */
import { $, $$, browser, expect } from "@wdio/globals";
import { openApp, openScreen, screenshot } from "../support/app.ts";

interface MadeFile {
  name: string;
  start: string;
}

/* The file of each published return, made in the page from the forms that the app serves. */
const madeFiles = () =>
  browser.executeAsync((done: (files?: MadeFile[] | string) => void) => {
    void (async () => {
      const modulePath = "/src/core/publishedReturns.ts";
      const { PUBLISHED_RETURNS, publishedReturnFile } = await import(modulePath);
      const made: MadeFile[] = [];
      for (const one of PUBLISHED_RETURNS) {
        const file: File = await publishedReturnFile(one);
        made.push({ name: file.name, start: await file.slice(0, 5).text() });
      }
      done(made);
    })().catch((err: unknown) => done(String(err)));
  }) as Promise<MadeFile[] | string>;

describe("Analyze a Return", () => {
  before(openApp);

  it("offers three published returns, and waits for a model to read them", async () => {
    await openScreen("Analyze a Return");
    const cards = $$('section[aria-label="Published returns"] button');
    await expect(cards).toBeElementsArrayOfSize(3);
    await expect($("button*=Katie Porter")).toBeDisabled();
    await expect($("button=Connect a model")).toBeDisplayed();
    await screenshot("analyze-start");
  });

  it("makes one PDF of each", async () => {
    expect(await madeFiles()).toEqual([
      { name: "Matt Mahan 2025.pdf", start: "%PDF-" },
      { name: "Katie Porter 2025.pdf", start: "%PDF-" },
      { name: "Xavier Becerra 2025.pdf", start: "%PDF-" },
    ]);
  });
});
