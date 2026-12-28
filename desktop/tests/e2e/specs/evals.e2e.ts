/*
 * The Evals tab in the real window, with no model: the way in and out, and a finished run after a
 * restart of the page.
 */
import { $, browser, expect } from "@wdio/globals";
import { invoke, openApp, openScreen, reloadApp, screenshot } from "../support/app.ts";

const runsKept = async () =>
  (
    await invoke<{ id: string }[]>("db_query", {
      sql: "SELECT id FROM evals.eval_runs",
      params: [],
    })
  ).length;

const evalReturns = () =>
  invoke<unknown[]>("db_query", {
    sql: "SELECT id FROM users WHERE email LIKE '%@eval.desktop.local'",
    params: [],
  });

describe("the evals", () => {
  before(openApp);

  it("have their own place in the sidebar, and a page each", async () => {
    await openScreen("Evals");
    await expect($("main").$("h1")).toHaveText("Evals");
    const documents = $('section[aria-label="Reading documents"]');
    for (const model of ["Claude Haiku 5.5", "Qwen4", "Gemma4 31b"])
      await expect(documents.$(`button*=${model}`)).toHaveText(
        expect.stringContaining("by the OpenReturn project"),
      );
    await screenshot("evals-list");
    await documents.$("button*=Qwen4").click();
    await expect($("main")).toHaveText(expect.stringContaining("qwen4:35b"));
    await screenshot("evals-other-model");
    await $("button*=All evals").click();
    await documents.$("button*=Claude Haiku 5.5").click();
    await expect($("main").$("h1")).toHaveText("Reading documents");
    await screenshot("evals-page");
    await $("button*=All evals").click();
    await $('section[aria-label="Reading a filed return"]').$("button*=Your own run").click();
    await expect($("main").$("h1")).toHaveText("Reading a filed return");
    /* The tab in the sidebar goes back to the list. */
    await openScreen("Evals");
    await expect($("main").$("h1")).toHaveText("Evals");
  });

  it("keep a run after a restart, and show it on the list", async () => {
    const before = await runsKept();
    await invoke("db_execute", {
      sql: `INSERT INTO evals.eval_runs (id, eval_id, model, scope, status, total, started_at)
            VALUES (?, 'ingest', 'test/model', 'short', 'completed', 2, '2099-01-01T00:00:00Z')`,
      params: ["e2e-run"],
    });
    const row = (id: string, share: number) =>
      JSON.stringify({
        id,
        name: `W-2 · ${id}`,
        share,
        seconds: 2,
        wrong: share < 1 ? [{ field: "box1", expected: 79_000, got: 7900 }] : [],
        detail: null,
      });
    for (const [position, json] of [row("right", 1), row("wrong", 0.5)].entries())
      await invoke("db_execute", {
        sql: "INSERT INTO evals.eval_rows (run_id, position, row_json) VALUES ('e2e-run', ?, ?)",
        params: [position, json],
      });
    await reloadApp();
    await openScreen("Evals");
    const card = $('section[aria-label="Reading documents"]').$("button*=Model");
    await expect(card).toHaveText(expect.stringContaining("75.0%"));
    await card.click();
    await expect($('[data-testid="eval-run"]')).toHaveText(
      expect.stringContaining("should be 79000, read as 7900"),
    );
    await screenshot("evals-run");
    /* The result of the project is in the list too, with no button to remove it. */
    await $("button=Remove").click();
    await browser.waitUntil(async () => (await runsKept()) === before);
    expect(await evalReturns()).toEqual([]);
  });
});
