/* npm run eval:ingest -- [model…] [--full] [--runs=N] [--doc=<part of a name>] [--out=<folder>] */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { answers, desktopDir, openAppPort, openAppStatusUrl } from "../../e2e/support/paths.ts";
import { optionsFromArgs, optionsToEnv } from "./options.ts";

if (!(await answers(openAppStatusUrl))) {
  console.error(
    `No test window on port ${openAppPort}. In another terminal, start one with a model key:\n` +
      "  op run --env-file=desktop/.env.op -- npm --prefix desktop run e2e:app",
  );
  process.exit(1);
}
const started = new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-");
const options = optionsFromArgs(
  process.argv.slice(2),
  join(desktopDir, ".scratch/evals/ingest", started),
);
console.log(
  `${options.tier} tier: ${options.models.map((model) => `${model.label} ×${model.runs}`).join(", ")}`,
);
const run = spawnSync("npx", ["wdio", "run", "evals/evals.conf.ts"], {
  cwd: desktopDir,
  stdio: "inherit",
  env: { ...process.env, ...optionsToEnv(options) },
});
process.exit(run.status ?? 1);
