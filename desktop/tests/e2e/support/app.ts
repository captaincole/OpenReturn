/* What a test does to the app, in the app's own words. Works in both run modes. */
import { $, browser } from "@wdio/globals";
import { join } from "node:path";
import { outputDir } from "./paths.ts";

/** Calls a command of the Rust kernel from inside the page, as the app itself does. */
export function invoke<T>(command: string, args: Record<string, unknown> = {}): Promise<T> {
  return browser.execute(
    (name, input) =>
      (
        window as unknown as {
          __TAURI__: { core: { invoke: (n: string, a: unknown) => Promise<unknown> } };
        }
      ).__TAURI__.core.invoke(name, input),
    command,
    args,
  ) as Promise<T>;
}

async function setupIsDone(): Promise<boolean> {
  const rows = await invoke<{ value: string }[]>("db_query", {
    sql: "SELECT value FROM desktop_settings WHERE key = 'setupDone'",
    params: [],
  });
  return rows[0]?.value === "true";
}

/** Waits for the app's page, and leaves the first-run setup screen when the app shows it. */
export async function openApp(): Promise<void> {
  await browser.waitUntil(async () => (await $("body").getText()).includes("OpenReturn"), {
    timeoutMsg: "The app's page did not show its name.",
  });
  /* The first-run screen comes a moment after the page. A key in the environment skips it. */
  await browser.waitUntil(
    async () => {
      if (await setupIsDone()) return true;
      const skip = $("button*=Skip for now");
      if (await skip.isExisting()) await skip.click();
      return false;
    },
    { timeoutMsg: "The first-run screen did not close." },
  );
  await $("nav").waitForDisplayed();
}

/**
 * Loads the app's page again, as a restart does. The reload command can return while the old
 * page is still on the screen, so a mark on the old page shows when it is gone.
 */
export async function reloadApp(): Promise<void> {
  const oldPageIsHere = () => browser.execute(() => "e2eOldPage" in window);
  await browser.execute(() => {
    Object.assign(window, { e2eOldPage: true });
  });
  await browser.refresh();
  /* The page answers nothing in the moment between the two. */
  await browser.waitUntil(async () => !(await oldPageIsHere().catch(() => true)), {
    timeoutMsg: "The page did not load again.",
  });
  await openApp();
}

/** Calls the app's own store (core/filingStore.ts) in the page. */
export function callStore(method: "seedAlexDemoFiling" | "deleteFiling", ...args: string[]) {
  return browser.executeAsync(
    (name: string, values: string[], done: (value: unknown) => void) => {
      void (async () => {
        const storePath = "/src/core/filingStore.ts";
        const kernelPath = "/src/kernel/tauriKernel.ts";
        const { FilingStore } = await import(storePath);
        const { createTauriKernel } = await import(kernelPath);
        done(await new FilingStore(createTauriKernel())[name](...values));
      })().catch((err: unknown) => done({ error: String(err) }));
    },
    method,
    args,
  );
}

export async function switchUser(name: "You" | "Alex Morales"): Promise<void> {
  await $('button[title="Switch user"]').click();
  await $(
    `button*=${name === "You" ? "Your own returns" : "Demo user: a made-up taxpayer"}`,
  ).click();
}

/** Opens a new sample return (Alex Morales), so what an earlier test left is gone. Gives its id. */
export async function openNewSampleReturn(): Promise<string> {
  const samples = () =>
    invoke<{ id: string }[]>("db_query", {
      sql: `SELECT m.filing_id AS id FROM filing_members m JOIN users u ON u.id = m.user_id
            WHERE u.email LIKE '%@demo.desktop.local'`,
      params: [],
    });
  for (const { id } of await samples()) await callStore("deleteFiling", id);
  await reloadApp();
  await switchUser("Alex Morales");
  await browser.waitUntil(async () =>
    (await $("nav").getText()).includes("Alex Morales 2025 Return"),
  );
  return (await samples())[0].id;
}

/** Opens one of the screens that the sidebar's top group lists. */
export async function openScreen(
  name:
    "Home" | "Documents" | "Analyze a Return" | "Ask the Tax Code" | "Reference Library" | "Evals",
): Promise<void> {
  await $("nav").$(`button*=${name}`).click();
}

/*
 * A window behind others pauses its color transitions, so a picture can show a button
 * halfway between two states. With no transitions the page is always in its final state.
 */
export const withoutTransitions = () =>
  browser.execute(() => {
    if (document.getElementById("e2e-no-transitions")) return;
    const style = document.createElement("style");
    style.id = "e2e-no-transitions";
    style.textContent = "*, *::before, *::after { transition: none !important; }";
    document.head.append(style);
  });

export async function screenshot(name: string): Promise<void> {
  await withoutTransitions();
  await browser.saveScreenshot(join(outputDir, `${name}.png`));
}
