/*
 * Opens a copy of the app to try things in: it runs no test, its data folder is new and empty
 * at each start, and it never touches a person's returns. First-run setup is skipped by default
 * so dev and test sessions open straight into the app.
 *
 *   npm run sandbox                                                   no model
 *   op run --env-file=desktop/.env.op -- npm run sandbox              with the keys of that file
 *   npm run sandbox -- --setup                                        show the first-run setup screen
 *
 * It stays open, and `npm run e2e`, the evals and a coding agent use its window.
 *
 * A model key is asked for once, at this start. This command keeps it, and gives it to each
 * window that `npm run sandbox:restart` opens. A restart that fails does not end the command,
 * so the next one still has the key. Ctrl-C ends it, and so does closing the window.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import {
  answers,
  appBinary,
  desktopDir,
  devServerUrl,
  sandboxControlDir,
  sandboxDataDir,
  sandboxPort,
  sandboxStatusUrl,
  waitUntilAnswers,
} from "../tests/e2e/support/paths.ts";
import { sandboxControl, type SandboxState } from "./sandboxControl.ts";

const control = sandboxControl(sandboxControlDir);

if (control.read() || (await answers(sandboxStatusUrl))) {
  console.error(
    `A sandbox already runs (port ${sandboxPort}). Use \`npm run sandbox:restart\` in its folder for a new window, or stop it with Ctrl-C.`,
  );
  process.exit(1);
}
control.clear();

let state: SandboxState = { attempts: 0, problem: null };

let app: ChildProcess | undefined;
let devServer: ChildProcess | undefined;
let restarting = false;

const hasEnded = (child: ChildProcess) => child.exitCode !== null || child.signalCode !== null;

async function end(child: ChildProcess | undefined): Promise<void> {
  if (!child || hasEnded(child)) return;
  const ended = new Promise((done) => child.once("exit", done));
  child.kill();
  await ended;
}

function buildRust(): Promise<boolean> {
  const build = spawn("cargo", ["build"], { cwd: join(desktopDir, "src-tauri"), stdio: "inherit" });
  return new Promise((done) => {
    build.once("error", () => done(false));
    build.once("exit", (code) => done(code === 0));
  });
}

/** The debug build loads its page from the Vite dev server. One that already runs is used. */
async function startDevServer(): Promise<void> {
  if (await answers(devServerUrl)) return;
  devServer = spawn(
    join(desktopDir, "node_modules/.bin/vite"),
    ["--port", new URL(devServerUrl).port, "--strictPort"],
    { cwd: desktopDir, stdio: "ignore" },
  );
  await waitUntilAnswers(devServerUrl, 60_000);
}

const showSetup = process.argv.includes("--setup") || process.env.OPENRETURN_SHOW_SETUP === "1";

function startApp(): void {
  const opened = spawn(appBinary, [], {
    stdio: "inherit",
    env: {
      ...process.env,
      OPENRETURN_DESKTOP_DATA_DIR: sandboxDataDir,
      ...(showSetup ? { OPENRETURN_SHOW_SETUP: "1" } : { OPENRETURN_SKIP_SETUP: "1" }),
      /* The app's own WebDriver server starts only when this is set. */
      TAURI_WEBDRIVER_PORT: String(sandboxPort),
    },
  });
  app = opened;
  opened.once("exit", () => {
    if (app !== opened) return;
    app = undefined;
    /* A person closed the window. One that ends while a restart opens it is a failed restart. */
    if (!restarting) stop();
  });
}

async function closeWindow(): Promise<void> {
  const closing = app;
  app = undefined;
  await end(closing);
  await end(devServer);
}

/*
 * The page reloads by itself after a change and the Rust side does not, so a start that skips
 * the build can run a new page on an old app. A build that fails leaves the old window open.
 */
async function openWindow(): Promise<void> {
  if (!(await buildRust())) throw new Error("The Rust build failed, so no new window opened.");
  await closeWindow();
  rmSync(sandboxDataDir, { recursive: true, force: true });
  mkdirSync(sandboxDataDir, { recursive: true });
  await startDevServer();
  startApp();
  await waitUntilAnswers(sandboxStatusUrl, 60_000);
}

async function restart(): Promise<void> {
  restarting = true;
  const problem = await openWindow().then(
    () => null,
    (error: Error) => error.message,
  );
  restarting = false;
  state = { attempts: state.attempts + 1, problem };
  control.write(state);
  console.log(problem ?? "The sandbox has a new window.");
}

function stop(): void {
  control.clear();
  app?.kill();
  devServer?.kill();
  process.exit(0);
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
process.on("SIGHUP", stop);

try {
  await openWindow();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  app?.kill();
  devServer?.kill();
  process.exit(1);
}
console.log(
  `The sandbox is open: a copy of the app with its own empty data. It runs no test by itself.\nWebDriver: port ${sandboxPort}. Data: ${sandboxDataDir}`,
);

control.write(state);
setInterval(() => control.write(state), 1_000);
for (;;) {
  await new Promise((done) => setTimeout(done, 500));
  if (control.takeRestartRequest()) await restart();
}
