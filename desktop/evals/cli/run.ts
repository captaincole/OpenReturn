/*
 * Starts an eval from a terminal, on the Evals page of the sandbox. A person starts it with a
 * button there; this is for a coding agent, for other models, and for the report.
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import {
  answers,
  desktopDir,
  sandboxPort,
  sandboxStatusUrl,
} from "../../tests/e2e/support/paths.ts";
import { OPTIONS_VARIABLE, optionsFromArgs } from "./options.ts";

const now = () => new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-");
const options = optionsFromArgs(process.argv.slice(2), (evalId) =>
  join(desktopDir, ".scratch/evals", evalId, now()),
);
if (!(await answers(sandboxStatusUrl))) {
  console.error(
    `The sandbox is not open (port ${sandboxPort}). In another terminal, start it with a model key:\n` +
      "  op run --env-file=desktop/.env.op -- npm run sandbox",
  );
  process.exit(1);
}
const run = spawnSync("npx", ["wdio", "run", "evals/cli/evals.conf.ts"], {
  cwd: desktopDir,
  stdio: "inherit",
  env: { ...process.env, [OPTIONS_VARIABLE]: JSON.stringify(options) },
});
process.exit(run.status ?? 1);
