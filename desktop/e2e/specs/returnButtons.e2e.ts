/*
 * A return in the sidebar of the real window: hide its screens, rename it and delete it. The other
 * return stays, and the Rust kernel's database holds nothing of the deleted one.
 */
import { $, $$, browser, expect } from "@wdio/globals";
import { invoke, openApp, screenshot } from "../support/app.ts";

const NAME = "Practice return";

const ownReturns = async () =>
  (
    await invoke<{ id: string }[]>("db_query", {
      sql: `SELECT m.filing_id AS id FROM filing_members m JOIN users u ON u.id = m.user_id
            WHERE u.email LIKE '%@desktop.local' AND u.email NOT LIKE '%@demo.desktop.local'`,
      params: [],
    })
  ).map((row) => row.id);

const factsOf = (id: string) =>
  invoke<unknown[]>("db_query", {
    sql: "SELECT id FROM tax_facts WHERE filing_id = ?",
    params: [id],
  });

async function newReturn(): Promise<string> {
  const before = await ownReturns();
  await $("button*=New 2025 return").click();
  await browser.waitUntil(async () => (await ownReturns()).length === before.length + 1);
  const id = (await ownReturns()).find((known) => !before.includes(known))!;
  await invoke("db_execute", {
    sql: `INSERT INTO tax_facts (id, user_id, filing_id, tax_year, category, fact_key, fact_value, source_note)
          SELECT ?, user_id, filing_id, 2025, 'wages', 'wages.test', '1', 'verbal, test'
          FROM filing_members WHERE filing_id = ?`,
    params: [crypto.randomUUID(), id],
  });
  return id;
}

/* A new return is the first in the list. */
const pressOnNewest = async (button: "Rename" | "Delete") =>
  (await $$(`button[title="${button} this return"]`))[0].click();

async function deleteNewest(): Promise<void> {
  await pressOnNewest("Delete");
  await $("dialog").$("button=Delete this return").click();
  await $("dialog").waitForExist({ reverse: true });
}

describe("a return in the sidebar", () => {
  let kept = "";
  let gone = "";

  before(async () => {
    await openApp();
    await $('button[title="Switch user"]').click();
    await $("button*=Your own returns").click();
    kept = await newReturn();
    gone = await newReturn();
  });

  it("hides and shows the screens of each return on its own", async () => {
    const arrows = () => $$('button[aria-label^="Screens of"]');
    const states = async () => [
      await arrows()[0].getAttribute("aria-expanded"),
      await arrows()[1].getAttribute("aria-expanded"),
    ];
    const title = await $("header h1").getText();
    const screensShown = async () => (await $("nav").getText()).split("Ledger").length - 1;
    const before = await screensShown();
    /* Both were opened when they were made. */
    expect(await states()).toEqual(["true", "true"]);
    await screenshot("returns-in-sidebar");
    await arrows()[0].click();
    expect(await states()).toEqual(["false", "true"]);
    await screenshot("return-contracted");
    await arrows()[1].click();
    expect(await states()).toEqual(["false", "false"]);
    /* A return that another run left open keeps its own screens. */
    expect(await screensShown()).toBe(before - 2);
    /* An arrow opens nothing: the screen is the same. */
    await expect($("header h1")).toHaveText(title);
    await arrows()[0].click();
    expect(await states()).toEqual(["true", "false"]);
  });

  it("renames the return", async () => {
    await pressOnNewest("Rename");
    await $("dialog input").setValue(NAME);
    await $("button=Save the name").click();
    await browser.waitUntil(async () => (await $("nav").getText()).includes(NAME));
  });

  it("keeps the return when the person cancels", async () => {
    await pressOnNewest("Delete");
    await expect($("dialog")).toHaveText(expect.stringContaining(NAME));
    await screenshot("delete-return");
    await $("dialog").$("button=Cancel").click();
    await $("dialog").waitForExist({ reverse: true });
    expect(await ownReturns()).toContain(gone);
  });

  it("deletes that return only, and goes Home", async () => {
    await deleteNewest();
    await browser.waitUntil(async () => !(await $("nav").getText()).includes(NAME));
    await expect($("header h1")).toHaveText("Home");
    expect(await ownReturns()).not.toContain(gone);
    expect(await factsOf(gone)).toHaveLength(0);
    expect(await ownReturns()).toContain(kept);
    expect(await factsOf(kept)).toHaveLength(1);
  });

  it("leaves no test return behind", async () => {
    await deleteNewest();
    expect(await ownReturns()).not.toContain(kept);
  });
});
