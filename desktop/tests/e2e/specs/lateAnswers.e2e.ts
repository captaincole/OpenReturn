/*
 * Work that takes time, and a person who goes on in the meantime: what ends late must not land
 * on another form, return or conversation. A slow server on this computer stands in for the model.
 */
import { $, $$, browser, expect } from "@wdio/globals";
import { createServer, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { invoke, openApp, openNewSampleReturn, reloadApp, switchUser } from "../support/app.ts";

const screenOf = (name: string) => $("nav").$(`button*=${name}`).click();
const mainHas = async (text: string) => (await $("main").getText()).includes(text);
const composer = () => $("form input:not([type=file])");

/* The model settings of a new data folder. */
const FIRST_SETTINGS = { provider: "anthropic", customUrl: "" };

async function saveSettings(settings: Record<string, string>): Promise<void> {
  for (const [key, value] of Object.entries(settings))
    await invoke("db_execute", {
      sql: "INSERT OR REPLACE INTO desktop_settings (key, value) VALUES (?, ?)",
      params: [key, value],
    });
}

async function modelSettings(): Promise<Record<string, string>> {
  const rows = await invoke<{ key: string; value: string }[]>("db_query", {
    sql: "SELECT key, value FROM desktop_settings WHERE key IN ('provider', 'customUrl')",
    params: [],
  });
  return { ...FIRST_SETTINGS, ...Object.fromEntries(rows.map(({ key, value }) => [key, value])) };
}

const drafts = (filing: string) =>
  invoke<{ filename: string }[]>("db_query", {
    sql: "SELECT filename FROM user_documents WHERE filing_id = ? AND category = 'drafts'",
    params: [filing],
  });

function answerWith(response: ServerResponse, text: string): void {
  const chunks = [
    { choices: [{ index: 0, delta: { content: text } }] },
    { choices: [{ index: 0, delta: {}, finish_reason: "stop" }] },
  ];
  response.writeHead(200, { "content-type": "text/event-stream" });
  for (const chunk of chunks) response.write(`data: ${JSON.stringify(chunk)}\n\n`);
  response.end("data: [DONE]\n\n");
}

describe("work that ends late", () => {
  const waiting: ServerResponse[] = [];
  let saved: Record<string, string> = FIRST_SETTINGS;
  let server: Server;
  let filing = "";

  before(async () => {
    server = createServer((_request, response) => void waiting.push(response));
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    await openApp();
    saved = await modelSettings();
    await saveSettings({ provider: "custom", customUrl: `http://127.0.0.1:${port}/v1` });
    filing = await openNewSampleReturn();
  });

  after(async () => {
    server.closeAllConnections();
    server.close();
    await saveSettings(saved);
    await reloadApp();
  });

  it("shows a filled PDF under its own form only", async () => {
    await screenOf("Forms");
    await $("button=Fill PDF").waitForEnabled();
    await browser.execute(() => {
      const buttons = Array.from(document.querySelectorAll<HTMLElement>("main button"));
      buttons.find((button) => button.textContent === "Fill PDF")!.click();
      buttons.find((button) => button.textContent.includes("California Resident"))!.click();
    });
    await browser.waitUntil(async () => (await drafts(filing)).length === 1);
    expect((await drafts(filing))[0].filename).toBe("2025-form-1040.pdf");
    await $("button=Fill PDF").waitForEnabled();
    expect(await $$("main iframe").length).toBe(0);
  });

  it("keeps no PDF of answers that changed while it was filled", async () => {
    const before = (await drafts(filing)).length;
    await browser.execute((id) => {
      const buttons = Array.from(document.querySelectorAll<HTMLElement>("main button"));
      buttons.find((button) => button.textContent === "Fill PDF")!.click();
      const page = window as unknown as {
        __TAURI__: { core: { invoke: (name: string, args: unknown) => Promise<unknown> } };
      };
      void page.__TAURI__.core.invoke("db_execute", {
        sql: `INSERT INTO tax_facts
                (id, user_id, filing_id, tax_year, category, fact_key, fact_value, source_note)
              SELECT 'late-answer', user_id, filing_id, 2025, 'other', 'test.late', '1', 'test'
              FROM filing_members WHERE filing_id = ?`,
        params: [id],
      });
    }, filing);
    await $("button=Filling PDF…").waitForExist({ reverse: true });
    await browser.waitUntil(() => mainHas("An answer changed while the form was filled"));
    expect((await drafts(filing)).length).toBe(before);
    expect(await $$("main iframe").length).toBe(0);
  });

  it("keeps a half-written message in its own conversation", async () => {
    await screenOf("Talk to Cade");
    await composer().setValue("A half-written question");
    await screenOf("Deductions");
    await expect(composer()).toHaveValue("");
  });

  it("shows Cade at work when the person comes back, and then his answer", async () => {
    await screenOf("Talk to Cade");
    await composer().setValue("What is still missing?");
    await $("button=Send").click();
    await browser.waitUntil(() => waiting.length > 0);
    await screenOf("Ledger");
    await screenOf("Talk to Cade");
    await expect($("button=Working…")).toBeDisplayed();
    answerWith(waiting.shift()!, "Nothing is missing.");
    await browser.waitUntil(() => mainHas("Nothing is missing."));
    await $("button=Working…").waitForExist({ reverse: true });
  });

  it("says why when a dropped file cannot be read", async () => {
    await switchUser("You");
    await $("nav").$("button*=Documents").click();
    await browser.execute(() => {
      /* The page made this file, so it has no path, and WebKit fails when the app opens it. */
      const transfer = new DataTransfer();
      transfer.items.add(new File(["%PDF-1.4"], "gone.pdf", { type: "application/pdf" }));
      const drop = { bubbles: true, cancelable: true, dataTransfer: transfer };
      document.querySelector("main .mx-auto")!.dispatchEvent(new DragEvent("drop", drop));
    });
    await browser.waitUntil(() => mainHas("The files were not added"));
    await expect($("button=Add files")).toBeEnabled();
  });
});
