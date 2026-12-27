/*
 * Opens a copy of the app to try things in: it runs no test, its data folder is new and empty
 * at each start, and it never touches a person's returns or the system's key store.
 *
 *   npm run sandbox                                                   no model
 *   op run --env-file=desktop/.env.op -- npm run sandbox              with the keys of that file
 *
 * It stays open, and `npm run e2e`, the evals and a coding agent use its window. The app keeps
 * the environment it starts in, so a model key is asked for once, at this start.
 * Stop it with Ctrl-C.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import {
  answers,
  appBinary,
  desktopDir,
  devServerUrl,
  sandboxDataDir,
  sandboxPort,
  sandboxStatusUrl,
  waitUntilAnswers,
} from "../e2e/support/paths.ts";

if (await answers(sandboxStatusUrl)) {
  console.error(`A sandbox is already open (port ${sandboxPort}). Stop it first.`);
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
  console.error("The Rust build failed, so the sandbox did not start.");
  process.exit(1);
}

rmSync(sandboxDataDir, { recursive: true, force: true });
mkdirSync(sandboxDataDir, { recursive: true });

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
    OPENRETURN_DESKTOP_DATA_DIR: sandboxDataDir,
    OPENRETURN_KEYCHAIN: "off",
    /* The app's own WebDriver server starts only when this is set. */
    TAURI_WEBDRIVER_PORT: String(sandboxPort),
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

await waitUntilAnswers(sandboxStatusUrl, 60_000);
console.log(
  `The sandbox is open: a copy of the app with its own empty data. It runs no test by itself.\nWebDriver: port ${sandboxPort}. Data: ${sandboxDataDir}`,
);
