/*
 * Takes the pictures of the guides (static/screenshots/desktop-*.png) again, from the real
 * window. Run it after a change to a screen, and look at each picture before you commit it.
 *
 *   npm run sandbox            in one terminal, started with a model key
 *   npm run pictures
 *
 * Use a sandbox that holds no return yet: a picture shows every return of the sidebar.
 * With no key, the two pictures that need an answer of the model stay as they are.
 */
import { copyFileSync, existsSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { desktopDir, outputDir } from "./support/paths.ts";
import { config as window } from "./wdio.conf.ts";

/* The picture of the guides, and the screenshot of a test that it is. */
const PICTURES = {
  "desktop-summary": "docs-summary",
  "desktop-forms": "docs-forms",
  "desktop-library": "docs-library",
  "desktop-chat": "docs-chat",
  "desktop-ask": "docs-ask",
  "desktop-deductions": "deduction-answers",
  "desktop-law": "law-section",
  "desktop-returns": "return-contracted",
  "desktop-delete-return": "delete-return",
  "desktop-activity": "activity",
  "desktop-evals": "evals-page",
  "desktop-form-graph": "form-graph",
};

const guides = resolve(desktopDir, "../static/screenshots");
const shot = (name: string) => join(outputDir, `${name}.png`);

export const config: WebdriverIO.Config = {
  ...window,
  specs: [
    join(desktopDir, "tests/e2e/pictures/*.pictures.ts"),
    ...["activity", "deductions", "evals", "formGraph", "library", "returnButtons"].map((name) =>
      join(desktopDir, `tests/e2e/specs/${name}.e2e.ts`),
    ),
  ],
  mochaOpts: { ui: "bdd", timeout: 10 * 60_000 },
  onPrepare: async (...args) => {
    for (const name of Object.values(PICTURES)) rmSync(shot(name), { force: true });
    await (window.onPrepare as (...all: unknown[]) => unknown)(...args);
  },
  onComplete: async (...args) => {
    for (const [guide, name] of Object.entries(PICTURES)) {
      if (existsSync(shot(name))) copyFileSync(shot(name), join(guides, `${guide}.png`));
      else console.log(`not taken: ${guide}.png`);
    }
    await (window.onComplete as ((...all: unknown[]) => unknown) | undefined)?.(...args);
  },
};
