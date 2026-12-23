/* The places and ports that the test config and the app starter share. */
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const desktopDir = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const appBinary = join(desktopDir, "src-tauri/target/debug/openreturn-desktop");
export const devServerUrl = "http://localhost:1420";

/* The port of the WebDriver server inside a test app that stays open (`npm run e2e:app`). */
export const openAppPort = 4445;
export const openAppStatusUrl = `http://127.0.0.1:${openAppPort}/status`;

/* Screenshots and logs of a run, for a person or an agent to look at. Gitignored. */
export const outputDir = join(desktopDir, ".scratch/e2e");

/*
 * The data folder of the test app that stays open. Emptied at each start. It is outside
 * the project on purpose: a person may try a real document in the test app, and a real
 * document must never be stored inside the project, not even in an ignored folder.
 */
export const openAppDataDir = join(tmpdir(), "openreturn-e2e-app-data");

export async function answers(url: string): Promise<boolean> {
  try {
    const response = await fetch(url);
    return response.ok;
  } catch {
    return false;
  }
}

export async function waitUntilAnswers(url: string, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await answers(url)) return;
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`Nothing answered at ${url} in ${timeoutMs} ms.`);
}
