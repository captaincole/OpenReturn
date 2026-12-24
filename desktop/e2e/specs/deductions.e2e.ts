/*
 * The answer buttons of the deductions conversation in the real window, with no model: the
 * taps become one user message. The app is given a model address where nothing answers, so
 * the message is stored and Cade's turn then fails with an error in the chat.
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

const rows = (sql: string, params: string[] = []) =>
  invoke<Record<string, unknown>[]>("db_query", { sql, params });
const write = (sql: string, params: string[] = []) => invoke("db_execute", { sql, params });

const TEST_MODEL = { provider: "custom", customUrl: "http://127.0.0.1:9/v1" };
const CADE_ASKED = "A few yes or no questions about your 2025 come first.";
const HOME_QUESTION = "own your home";
const CAR_QUESTION = "register a car";

const saveSetting = (key: string, value: string) =>
  write("INSERT OR REPLACE INTO desktop_settings (key, value) VALUES (?, ?)", [key, value]);

describe("the answer buttons of the deductions", () => {
  const saved = new Map<string, string>();
  let thread = "";

  before(async () => {
    await openApp();
    for (const row of await rows("SELECT key, value FROM desktop_settings"))
      saved.set(String(row.key), String(row.value));
    for (const [key, value] of Object.entries(TEST_MODEL)) await saveSetting(key, value);
    thread = `${await openNewSampleReturn()}::deductions`;
    await $("nav").$("button*=Deductions").click();
    await browser.waitUntil(async () => (await $("main").getText()).includes("Deductions for"));
    await write(
      "INSERT INTO desktop_messages (id, thread_id, role, content) VALUES (?, ?, 'assistant', ?)",
      [crypto.randomUUID(), thread, CADE_ASKED],
    );
    /* A conversation reads its messages when it opens. */
    await reloadApp();
    await switchUser("Alex Morales");
    await $("nav").$("button*=Deductions").click();
    await browser.waitUntil(async () => (await $("main").getText()).includes(CADE_ASKED));
  });

  after(async () => {
    await write("DELETE FROM desktop_messages WHERE thread_id = ?", [thread]);
    for (const key of Object.keys(TEST_MODEL)) {
      const value = saved.get(key);
      if (value === undefined) await write("DELETE FROM desktop_settings WHERE key = ?", [key]);
      else await saveSetting(key, value);
    }
    await reloadApp();
  });

  it("sends the picked answers in one message, each with its question", async () => {
    await $("button=Pick your answers").waitForDisplayed();
    await $(`li*=${HOME_QUESTION}`).$("button=Yes").click();
    await $(`li*=${CAR_QUESTION}`).$("button=No").click();
    await screenshot("deduction-answers");
    await $("button=Send 2 answers").click();
    const sent = () =>
      rows("SELECT content FROM desktop_messages WHERE thread_id = ? AND role = 'user'", [thread]);
    await browser.waitUntil(async () => (await sent()).length === 1);
    const lines = String((await sent())[0].content).split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/own your home.*\? Yes\.$/);
    expect(lines[1]).toMatch(/register a car.*\? No\.$/);
  });
});
