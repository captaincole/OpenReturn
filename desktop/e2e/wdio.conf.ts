/*
 * End-to-end tests of the real desktop window (WebdriverIO). The app's own WebDriver
 * server answers the test: no external driver, so this runs on a Mac.
 *
 *   npm run e2e                               every test
 *   npm run e2e -- --spec e2e/specs/library.e2e.ts
 *
 * Two ways to run, chosen here with no setting:
 *
 * - The sandbox is open (`npm run sandbox`): the run uses that window. Nothing starts and
 *   nothing stops, so a run takes seconds, and a model key given to that app at its
 *   start serves every run. Data stays between runs until the app starts again.
 * - No sandbox is open: the Tauri service starts the app for the run, with a new, empty
 *   data folder and no key store, and stops it afterwards.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  answers,
  appBinary,
  desktopDir,
  devServerUrl,
  outputDir,
  sandboxPort,
  sandboxStatusUrl,
  waitUntilAnswers,
} from "./support/paths.ts";

/* A packaged check needs a fresh process and its own embedded page. */
const packaged = process.env.OPENRETURN_E2E_PACKAGED === "1";
const appIsOpen = !packaged && (await answers(sandboxStatusUrl));

let devServer: ChildProcess | undefined;

const shared: WebdriverIO.Config = {
  runner: "local",
  specs: [join(desktopDir, "e2e/specs/**/*.e2e.ts")],
  /* One window, so one spec file at a time. */
  maxInstances: 1,
  framework: "mocha",
  reporters: ["spec"],
  /* "warn" prints one line per poll while the service looks for the window by its title. */
  logLevel: "error",
  waitforTimeout: 20_000,
  mochaOpts: { ui: "bdd", timeout: 120_000 },
  capabilities: [{ browserName: "tauri" }],
  onPrepare: () => {
    mkdirSync(outputDir, { recursive: true });
  },
};

const useOpenApp: WebdriverIO.Config = {
  ...shared,
  hostname: "127.0.0.1",
  port: sandboxPort,
  path: "/",
};

const startAppForRun: WebdriverIO.Config = {
  ...shared,
  services: [
    [
      "@wdio/tauri-service",
      {
        appBinaryPath: appBinary,
        env: {
          OPENRETURN_DESKTOP_DATA_DIR: mkdtempSync(join(tmpdir(), "openreturn-e2e-")),
          /* No Keychain in a test run: a read of it stops the run at a password prompt. */
          OPENRETURN_KEYCHAIN: "off",
        },
      },
    ],
  ],
  /* The debug build loads its page from the Vite dev server. */
  onPrepare: async () => {
    mkdirSync(outputDir, { recursive: true });
    if (packaged || (await answers(devServerUrl))) return;
    devServer = spawn("npm", ["run", "dev"], { cwd: desktopDir, stdio: "ignore" });
    await waitUntilAnswers(devServerUrl, 60_000);
  },
  onComplete: () => {
    devServer?.kill();
  },
};

export const config: WebdriverIO.Config = appIsOpen ? useOpenApp : startAppForRun;
