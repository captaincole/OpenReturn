/*
 * The pictures of the guides that no test takes: the sample return's screens, and, when the
 * window has a model key, a conversation with Cade and an answer of Canon. Made-up people only.
 */
import { $, browser } from "@wdio/globals";
import { resolve } from "node:path";
import { askTheTaxCode } from "../intake/ask.ts";
import { Intake, openScreen, startReturn } from "../intake/chat.ts";
import { Summary } from "../intake/summary.ts";
import {
  callStore,
  invoke,
  openApp,
  openNewSampleReturn,
  screenshot as shoot,
} from "../support/app.ts";

const W2 = resolve(
  import.meta.dirname,
  "../../../../engine/tests/scenarios/alex/docs/01-alex-w2.pdf",
);
const TWO_JOBS =
  "Hi Cade, I am Alex. I had two jobs in 2025, at Brightside Logistics and at Harbor Cafe. " +
  "Please make an upload card for each W-2.";
const FIRST_W2 = "Here is the W-2 from Brightside Logistics.";

const shows = (text: string) =>
  browser.waitUntil(async () => (await $("main").getText()).includes(text), {
    timeoutMsg: `The screen does not show "${text}".`,
  });

/* A clicked button keeps a focus ring, which a guide should not show. */
async function screenshot(name: string): Promise<void> {
  await browser.execute(() => (document.activeElement as HTMLElement | null)?.blur());
  await shoot(name);
}

describe("the pictures of the guides", () => {
  before(async () => {
    await openApp();
    await openNewSampleReturn();
  });

  it("the summary of a return", async () => {
    await openScreen("Summary");
    await shows("$585");
    await screenshot("docs-summary");
  });

  it("a filled form", async () => {
    await openScreen("Forms");
    await $("button=Fill PDF").click();
    await $("button=Re-fill PDF").waitForDisplayed();
    await browser.pause(3000); // the WebView draws the PDF, and says nothing when it is done
    await screenshot("docs-forms");
  });

  it("the Reference Library", async function () {
    const status = await invoke<{ corpusDocCount: number }>("corpus_status");
    if (status.corpusDocCount === 0) return this.skip();
    await openScreen("Reference Library");
    await $("button=Forms and publications").click();
    await $("input[placeholder*='find a document']").waitForDisplayed();
    await screenshot("docs-library");
  });

  it("a conversation with Cade, and an answer of Canon", async function () {
    if ((await invoke<string>("keychain_key_source", { provider: "anthropic" })) === "none")
      return this.skip();
    await $('button[title="Switch user"]').click();
    await $("button*=Your own returns").click();
    const summary = new Summary("Pictures");
    const filing = await startReturn();
    const intake = new Intake(filing, summary);
    await intake.say("return", "Two jobs", { text: TWO_JOBS });
    await intake.say("return", "The first W-2", { text: FIRST_W2, file: W2 });
    await screenshot("docs-chat");
    await askTheTaxCode(summary);
    await screenshot("docs-ask");
    await callStore("deleteFiling", filing);
  });
});
