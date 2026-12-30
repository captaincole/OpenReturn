/*
 * A whole intake with a real model, in the real window: Alex to his filled forms, and
 * Madison through her documents and the deductions conversation. It costs model calls and
 * takes minutes, so it is not part of `npm run e2e` and does not run on GitHub.
 *
 *   npm run sandbox                       in one terminal, started with a model key
 *   npm run e2e:intake                    both; or: -- --spec tests/e2e/intake/alex.intake.ts
 *
 * Read the result in .scratch/intake/<name>/summary.md, and the talk in transcript.md.
 */
import { join } from "node:path";
import { desktopDir } from "./support/paths.ts";
import { config as window } from "./wdio.conf.ts";

export const config: WebdriverIO.Config = {
  ...window,
  specs: [join(desktopDir, "tests/e2e/intake/*.intake.ts")],
  mochaOpts: { ui: "bdd", timeout: 60 * 60_000 },
};
