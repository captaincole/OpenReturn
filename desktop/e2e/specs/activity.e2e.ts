/*
 * The Activity tab in the real window: a turn that failed is there, with its reason. The app
 * is given a model address where nothing answers, so no model is needed.
 */
import { $, browser, expect } from "@wdio/globals";
import {
  invoke,
  openApp,
  openNewSampleReturn,
  reloadApp,
  screenshot,
  switchUser,
} from "../support/app.ts";

const MESSAGE = "What is still missing?";
const NOWHERE = { provider: "custom", customUrl: "http://127.0.0.1:9/v1" };

const write = (sql: string, params: string[]) => invoke("db_execute", { sql, params });

describe("the activity of a return", () => {
  const saved = new Map<string, string>();

  before(async () => {
    await openApp();
    const settings = await invoke<{ key: string; value: string }[]>("db_query", {
      sql: "SELECT key, value FROM desktop_settings",
      params: [],
    });
    for (const { key, value } of settings) saved.set(key, value);
    for (const [key, value] of Object.entries(NOWHERE))
      await write("INSERT OR REPLACE INTO desktop_settings (key, value) VALUES (?, ?)", [
        key,
        value,
      ]);
    await openNewSampleReturn();
    await reloadApp();
    await switchUser("Alex Morales");
  });

  after(async () => {
    for (const key of Object.keys(NOWHERE)) {
      const value = saved.get(key);
      if (value === undefined) await write("DELETE FROM desktop_settings WHERE key = ?", [key]);
      else
        await write("INSERT OR REPLACE INTO desktop_settings (key, value) VALUES (?, ?)", [
          key,
          value,
        ]);
    }
    await reloadApp();
  });

  it("shows a turn that failed, and the step that broke", async () => {
    await $("nav").$("button*=Talk to Cade").click();
    await $("form input:not([type=file])").setValue(MESSAGE);
    await $("button=Send").click();
    await browser.waitUntil(async () => (await $("main").getText()).includes("Error:"), {
      timeout: 60_000,
    });
    await $("nav").$("button*=Ledger").click();
    await $("button=Activity").click();
    const turn = $('[data-testid="trace-turn"]');
    await turn.waitForDisplayed();
    expect(await turn.getText()).toContain(MESSAGE);
    await turn.$("summary").click();
    await expect(turn).toHaveText(expect.stringContaining("The model failed"));
    await screenshot("activity");
  });
});
