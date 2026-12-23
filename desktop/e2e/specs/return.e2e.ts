/*
 * The demo user's return in the real window, with no model: an upload card shows in its
 * own conversation and can be skipped, and a filled PDF is marked out of date after a fact
 * is deleted. The database trigger behind the mark runs in the Rust kernel's SQLite here.
 */
import { $, browser, expect } from "@wdio/globals";
import { invoke, openApp, screenshot } from "../support/app.ts";

const STALE = "Your answers changed after this file was made";
const openReturnScreen = (name: string) => $("nav").$(`button*=${name}`).click();
const bodyHas = async (text: string) => (await $("body").getText()).includes(text);

async function switchUser(name: "You" | "Alex Morales"): Promise<void> {
  await $('button[title="Switch user"]').click();
  await $(
    `button*=${name === "You" ? "Your own returns" : "Demo user: a made-up taxpayer"}`,
  ).click();
}

async function askForUpload(title: string, conversation: "return" | "deductions"): Promise<void> {
  await invoke("db_execute", {
    sql: `INSERT INTO requested_actions
            (id, user_id, filing_id, tax_year, conversation, kind, title, detail, document_type)
          SELECT ?, m.user_id, m.filing_id, 2025, ?, 'upload', ?, 'Needed for the test', 'W-2'
          FROM filing_members m JOIN users u ON u.id = m.user_id
          WHERE u.email LIKE '%@demo.desktop.local'`,
    params: [crypto.randomUUID(), conversation, title],
  });
}

describe("the demo user's return", () => {
  before(async () => {
    await openApp();
    await switchUser("Alex Morales");
    await browser.waitUntil(() => bodyHas("Alex Morales 2025 Return"));
  });

  it("shows an upload card in the conversation that asked, until it is skipped", async () => {
    await askForUpload("W-2 from Acme", "return");
    await askForUpload("Form 1098 from the bank", "deductions");
    /* A return reads its cards when it opens. */
    await switchUser("You");
    await switchUser("Alex Morales");
    await openReturnScreen("Cade");
    await browser.waitUntil(() => bodyHas("W-2 from Acme"));
    expect(await bodyHas("Form 1098 from the bank")).toBe(false);
    await screenshot("upload-card");
    await $("button=Skip").click();
    await browser.waitUntil(async () => !(await bodyHas("W-2 from Acme")));
  });

  it("marks a filled PDF out of date after a fact is deleted", async () => {
    await openReturnScreen("Forms");
    await $("button=Fill PDF").click();
    await $("button=Re-fill PDF").waitForDisplayed();
    await openReturnScreen("Ledger");
    await $("button*=Documents (").click();
    await browser.waitUntil(() => bodyHas("2025-form-1040.pdf"));
    expect(await bodyHas(STALE)).toBe(false);

    await $("button*=Tax Facts (").click();
    await $("button=Delete").click();
    await $("button*=Documents (").click();
    await browser.waitUntil(() => bodyHas(STALE));
    await screenshot("out-of-date-pdf");
  });
});
