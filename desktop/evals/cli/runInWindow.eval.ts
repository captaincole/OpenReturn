/*
 * Opens the page of an eval in the sandbox, starts it with each model, and prints each document
 * as it is done. It writes results.json, and the report of a full ingest run.
 */
import { $, browser } from "@wdio/globals";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { invoke, openApp, openScreen } from "../../tests/e2e/support/app.ts";
import type { IngestDetail } from "../ingest/reading.ts";
import { publishReport, type IngestResult } from "../ingest/report.ts";
import { EVAL_REASONING, type EvalModel } from "../lib/models.ts";
import { scoreOf, type EvalRow, type EvalRun } from "../types.ts";
import { OPTIONS_VARIABLE, type CliOptions } from "./options.ts";
import { publishRun } from "./publish.ts";

const text = process.env[OPTIONS_VARIABLE];
if (!text) throw new Error("Start an eval with its own command (see desktop/evals/README.md).");
const { evalId, scope, models, filter, publish, outDir } = JSON.parse(text) as CliOptions;

const serverInSettings = () =>
  invoke<{ value: string }[]>("db_query", {
    sql: "SELECT value FROM desktop_settings WHERE key = 'ollamaUrl'",
    params: [],
  });
/* The Rust side sends a model request only to an address that Settings holds. */
const saveServer = (url: string) =>
  invoke("db_execute", {
    sql: "INSERT OR REPLACE INTO desktop_settings (key, value) VALUES ('ollamaUrl', ?)",
    params: [url],
  });

async function requireKey(model: EvalModel): Promise<void> {
  if (model.url) return void (await saveServer(model.url));
  const provider = model.id.split("/")[0];
  if ((await invoke<string>("keychain_key_source", { provider })) === "none")
    throw new Error(
      `No ${provider} key. Start the sandbox with one (see desktop/evals/README.md).`,
    );
}

const start = (model: EvalModel) => {
  const [provider, ...name] = model.id.split("/");
  const local = model.url ? { baseUrl: model.url, reasoningEffort: EVAL_REASONING } : {};
  return browser.execute(
    (options) => {
      void (async () => {
        const [runs, kernel] = ["/evals/runs.ts", "/src/kernel/tauriKernel.ts"];
        const { startRun } = await import(runs);
        const { createTauriKernel } = await import(kernel);
        await startRun({ ...options, kernel: createTauriKernel() });
      })();
    },
    {
      model: { provider, model: name.join("/"), ...local },
      evalId,
      scope,
      filter,
      repeat: model.runs,
    },
  );
};

/* The run as it is now, without the rows that were printed. */
const progress = (from: number) =>
  browser.executeAsync((seen: number, done: (run: EvalRun | null) => void) => {
    const runs = "/evals/runs.ts";
    void import(runs).then(({ latestRun }) => {
      const run = latestRun.get() as EvalRun | null;
      done(run && { ...run, rows: run.rows.slice(seen) });
    });
  }, from);

function print(row: EvalRow): void {
  const share = row.share === null ? "not recorded" : `${Math.round(row.share * 100)}%`;
  console.log(`${row.name}: ${share}, ${row.seconds.toFixed(1)} s`);
  if (row.note) console.log(`    ${row.note}`);
  for (const { field, expected, got } of row.wrong)
    console.log(`    ${field}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(got)}`);
}

async function follow(): Promise<{ run: EvalRun; rows: EvalRow[] }> {
  const rows: EvalRow[] = [];
  let run: EvalRun | null = null;
  do {
    await browser.pause(700);
    run = await progress(rows.length);
    run?.rows.forEach(print);
    rows.push(...(run?.rows ?? []));
  } while (run === null || run.status === "running");
  return { run, rows };
}

describe(`the ${evalId} eval`, () => {
  const all: { model: EvalModel; rows: EvalRow[] }[] = [];
  let server: string | undefined;

  before(async () => {
    mkdirSync(outDir, { recursive: true });
    await openApp();
    server = (await serverInSettings())[0]?.value;
    await openScreen("Evals");
    const back = $("button*=All evals");
    if (await back.isExisting()) await back.click();
    await $("main")
      .$(`button*=${evalId === "ingest" ? "Reading documents" : "Reading a filed return"}`)
      .click();
  });
  after(async () => {
    if (server) await saveServer(server);
  });

  for (const model of models)
    it(`${model.label}`, async () => {
      await requireKey(model);
      await start(model);
      const { run, rows } = await follow();
      all.push({ model, rows });
      writeFileSync(join(outDir, "results.json"), JSON.stringify(all, null, 2));
      const { mean, perfect, read, notRead } = scoreOf(rows);
      const share = mean === null ? "nothing" : `${(mean * 100).toFixed(1)}% of the values`;
      console.log(
        `${model.label}: ${share}, ${perfect} of ${read} perfect, ${notRead} not recorded`,
      );
      console.log(`Results: ${join(outDir, "results.json")}`);
      if (run.status !== "completed") throw new Error(run.error ?? `The run was ${run.status}.`);
      if (publish && !filter) console.log(`Published: ${publishRun(run, rows)}`);
      if (evalId === "ingest" && scope === "full" && !filter) {
        const results = all.flatMap((one) =>
          one.rows.map((row): IngestResult => ({
            ...(row.detail as IngestDetail),
            model: one.model.label,
          })),
        );
        const used = all.map((one) => one.model);
        console.log(`Report: ${publishReport(used, results)}`);
      }
    });
});
