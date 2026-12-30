/* The eval commands use the sandbox, started with a model key: see ../README.md. */
import { join } from "node:path";
import { desktopDir } from "../../tests/e2e/support/paths.ts";
import { config as window } from "../../tests/e2e/wdio.conf.ts";

export const config: WebdriverIO.Config = {
  ...window,
  specs: [join(desktopDir, "evals/cli/runInWindow.eval.ts")],
  mochaOpts: { ui: "bdd", timeout: 24 * 60 * 60_000 },
};
