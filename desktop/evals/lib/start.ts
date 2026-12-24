/* Starts an eval in the test window that is open, and passes its options to the test process. */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { answers, desktopDir, openAppPort, openAppStatusUrl } from "../../e2e/support/paths.ts";
import type { EvalModel } from "./models.ts";

/* WebdriverIO has no place for options of ours. */
const VARIABLE = "OPENRETURN_EVAL_OPTIONS";

export const newOutDir = (evalName: string) =>
  join(
    desktopDir,
    ".scratch/evals",
    evalName,
    new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-"),
  );

export const valueOf = (args: string[], name: string) =>
  args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);

export async function startEval(evalName: string, options: { models: EvalModel[] }) {
  if (!(await answers(openAppStatusUrl))) {
    console.error(
      `No test window on port ${openAppPort}. In another terminal, start one with a model key:\n` +
        "  op run --env-file=desktop/.env.op -- npm --prefix desktop run e2e:app",
    );
    process.exit(1);
  }
  console.log(options.models.map((model) => `${model.label} ×${model.runs}`).join(", "));
  const spec = join(desktopDir, `evals/${evalName}/${evalName}.eval.ts`);
  const run = spawnSync("npx", ["wdio", "run", "evals/evals.conf.ts", "--spec", spec], {
    cwd: desktopDir,
    stdio: "inherit",
    env: { ...process.env, [VARIABLE]: JSON.stringify(options) },
  });
  process.exit(run.status ?? 1);
}

export function evalOptions<Options>(): Options {
  const text = process.env[VARIABLE];
  if (!text) throw new Error("Start an eval with its own command (see desktop/evals/README.md).");
  return JSON.parse(text) as Options;
}
