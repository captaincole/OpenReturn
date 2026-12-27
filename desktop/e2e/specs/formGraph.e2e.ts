/* The form graph of the Reference Library in the real window: the drawing, a form, and back. */
import { $, $$, browser, expect } from "@wdio/globals";
import { openApp, openScreen, screenshot } from "../support/app.ts";

const card = (name: string) => $(`svg [role="button"][aria-label^="${name}:"]`);

describe("the form graph", () => {
  before(async () => {
    await openApp();
    await openScreen("Reference Library");
    await $("main").$("button=Form graph").click();
    await card("Form 1040").waitForExist();
  });

  it("draws every federal form, and the arrows of the one that is pointed at", async () => {
    expect(await $$('svg [role="button"]').length).toBeGreaterThan(180);
    await screenshot("form-graph");
    /* An event and not the pointer: a pointer that is there already sends none. */
    await browser.execute(
      (element) => element.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })),
      await card("Schedule D").getElement(),
    );
    await browser.waitUntil(async () => (await $$('path[marker-end*="active"]').length) > 10);
  });

  it("opens a form with its lines, goes to a form that it reads, and back to the graph", async () => {
    await card("Schedule D").click();
    await expect($("main h1")).toHaveText("Schedule D");
    await expect($("main table")).toBeDisplayed();
    await screenshot("form-graph-form");
    await $("main").$("button*=Form 8949").click();
    await expect($("main h1")).toHaveText("Form 8949");
    await $("button*=All forms").click();
    await expect(card("Form 1040")).toBeDisplayed();
  });

  it("goes to California's forms, and leaves for another tab", async () => {
    await card("State return").click();
    await expect(card("Form 540")).toBeDisplayed();
    await $("main").$("button*=IRS and FTB").click();
    await expect($("main").$("button*=Search the text")).toBeDisplayed();
  });
});
