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
      const skip = await $("button*=Skip for now");
      if (await skip.isExisting()) await skip.click();
      return false;
    },
    { timeoutMsg: "The first-run screen did not close." },
  );
  await $("nav").waitForDisplayed();
}

/** Opens one of the screens that the sidebar's top group lists. */
export async function openScreen(
  name: "Home" | "Documents" | "Ask the Tax Code" | "Reference Library",
): Promise<void> {
  await $("nav").$(`button*=${name}`).click();
}

export async function screenshot(name: string): Promise<void> {
  await browser.saveScreenshot(join(outputDir, `${name}.png`));
}
