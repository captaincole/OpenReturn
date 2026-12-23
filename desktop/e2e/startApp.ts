/*
 * Starts one test copy of the app and leaves it open, so many test runs (and a coding
 * agent) use the same window with no restart between them.
 *
 *   npm run e2e:app                                       no model
 *   op run --env-file=.env.op -- npm run e2e:app          with the keys of that file
 *
 * The app keeps the environment it starts in, so a model key is asked for once, at this
 * start, and not at each test run. `npm run e2e` finds this app and uses it.
 *
 * - Its data folder is new and empty at each start: it never touches the developer's data.
 * - It never reads the system's key store.
 * - Stop it with Ctrl-C.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import {
  answers,
  appBinary,
  desktopDir,
  devServerUrl,
  openAppDataDir,
  openAppPort,
  openAppStatusUrl,
  waitUntilAnswers,
} from "./support/paths.ts";

if (await answers(openAppStatusUrl)) {
  console.error(`A test app already answers on port ${openAppPort}. Stop it first.`);
  process.exit(1);
}

/*
 * Build the Rust side first. The page reloads by itself after a change and the Rust side
 * does not, so a start that skips the build can run a new page on an old app.
 */
const build = spawnSync("cargo", ["build"], {
  cwd: join(desktopDir, "src-tauri"),
  stdio: "inherit",
});
if (build.status !== 0) {
  console.error("The Rust build failed, so the test app did not start.");
  process.exit(1);
}

rmSync(openAppDataDir, { recursive: true, force: true });
mkdirSync(openAppDataDir, { recursive: true });

/* The debug build loads its page from the Vite dev server. */
const devServerWasUp = await answers(devServerUrl);
const devServer: ChildProcess | undefined = devServerWasUp
  ? undefined
  : spawn("npm", ["run", "dev"], { cwd: desktopDir, stdio: "ignore" });
await waitUntilAnswers(devServerUrl, 60_000);

const app = spawn(appBinary, [], {
  stdio: "inherit",
  env: {
    ...process.env,
    OPENRETURN_DESKTOP_DATA_DIR: openAppDataDir,
    OPENRETURN_KEYCHAIN: "off",
    /* The app's own WebDriver server starts only when this is set. */
    TAURI_WEBDRIVER_PORT: String(openAppPort),
  },
});

const stop = () => {
  app.kill();
  devServer?.kill();
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
app.on("exit", (code) => {
  devServer?.kill();
  process.exit(code ?? 0);
});

await waitUntilAnswers(openAppStatusUrl, 60_000);
console.log(`The test app is open. WebDriver: port ${openAppPort}. Data: ${openAppDataDir}`);
