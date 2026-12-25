/*
 * Runs the ingest eval in the app's window: each document of the scenarios, read by each model.
 * run.ts starts it and passes the options. It writes results.json after each document, so a
 * run that stops keeps what it has.
 */
import { browser } from "@wdio/globals";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { invoke, openApp } from "../../e2e/support/app.ts";
import { desktopDir } from "../../e2e/support/paths.ts";
import { EVAL_REASONING, type EvalModel } from "../lib/models.ts";
import { loadCases, type IngestCase } from "./cases.ts";
import { optionsFromEnv } from "./options.ts";
import type { Reading } from "./reading.ts";
import { publishReport, type IngestResult } from "./report.ts";
import { scoreDoc } from "./score.ts";

const READ_MS = 20 * 60_000; // one document on a slow local model

const write = (sql: string, params: string[]) => invoke("db_execute", { sql, params });
const saveSetting = (key: string, value: string) =>
  write("INSERT OR REPLACE INTO desktop_settings (key, value) VALUES (?, ?)", [key, value]);

function configOf(model: EvalModel) {
  const [provider, ...name] = model.id.split("/");
  const shared = { provider, model: name.join("/") };
  return model.url ? { ...shared, baseUrl: model.url, reasoningEffort: EVAL_REASONING } : shared;
}

/* The page reads the document on its own; the test asks now and then whether it is done. */
async function readInPage(model: EvalModel, testCase: IngestCase): Promise<Reading> {
  await browser.execute(
    (args) => {
      const state: { reading?: unknown; broken?: string } = {};
      Object.assign(window, { evalState: state });
      void (async () => {
        const modulePath = "/evals/ingest/inPage.ts";
        const { readDocument } = await import(modulePath);
        state.reading = await readDocument(args);
      })().catch((err: unknown) => {
        state.broken = String(err);
      });
    },
    {
      model: configOf(model),
      filename: basename(testCase.pdf),
      base64: readFileSync(testCase.pdf).toString("base64"),
    },
  );
  type State = { reading?: Reading; broken?: string };
  let state: State = {};
  await browser.waitUntil(
    async () => {
      state = await browser.execute(() => (window as unknown as { evalState: State }).evalState);
      return Boolean(state?.reading ?? state?.broken);
    },
    { timeout: READ_MS, interval: 500, timeoutMsg: `${testCase.doc}: no reading in time` },
  );
  if (!state.reading) throw new Error(`${testCase.doc}: the page broke: ${state.broken}`);
  return state.reading;
}

/* The Rust side sends a model request only to an address that Settings holds. */
async function connect(model: EvalModel): Promise<void> {
  if (model.url) return void (await saveSetting("ollamaUrl", model.url));
  const provider = model.id.split("/")[0];
  if ((await invoke<string>("keychain_key_source", { provider })) === "none")
    throw new Error(`No ${provider} key. Start the window with one (see desktop/evals/README.md).`);
}

describe("the ingest eval", () => {
  const { tier, models, docFilter, outDir } = optionsFromEnv();
  const results: IngestResult[] = [];
  let ollamaUrl: string | undefined;

  before(async () => {
    await openApp();
    mkdirSync(outDir, { recursive: true });
    const saved = await invoke<{ value: string }[]>("db_query", {
      sql: "SELECT value FROM desktop_settings WHERE key = 'ollamaUrl'",
      params: [],
    });
    ollamaUrl = saved[0]?.value;
  });

  after(async () => {
    if (ollamaUrl) await saveSetting("ollamaUrl", ollamaUrl);
  });

  for (const model of models)
    it(`${model.label} reads each document`, async () => {
      await connect(model);
      /* A name can be any document's, also one that the lite tier leaves out. */
      const cases = (await loadCases(docFilter ? "full" : tier)).filter(
        (testCase) => !docFilter || testCase.doc.includes(docFilter),
      );
      if (cases.length === 0) throw new Error(`No document matches "${docFilter}".`);
      for (const testCase of cases)
        for (let run = 1; run <= model.runs; run++) {
          const { facts, ...reading } = await readInPage(model, testCase);
          const score = scoreDoc(testCase.expected, facts);
          const shown = reading.error ? `ERROR ${reading.error}` : score.score.toFixed(2);
          console.log(`${model.label}  ${testCase.doc} #${run}: ${shown}`);
          results.push({
            model: model.label,
            doc: testCase.doc,
            type: testCase.type,
            run,
            score,
            ...reading,
          });
          const file = join(outDir, "results.json");
          writeFileSync(file, JSON.stringify({ tier, models, results }, null, 2));
        }
      const mine = results.filter((result) => result.model === model.label && !result.error);
      const mean = mine.reduce((sum, result) => sum + result.score.score, 0) / mine.length;
      const perfect = mine.filter((result) => result.score.score === 1).length;
      console.log(
        `${model.label}: ${(mean * 100).toFixed(1)}% of the values, ${perfect} of ${mine.length} runs perfect`,
      );
      /* Published after each model, so a long run shows results early. */
      if (tier === "full" && !docFilter)
        console.log(`Report: ${publishReport([{ tier, models, results }])}`);
      console.log(`Results: ${outDir.replace(`${desktopDir}/`, "desktop/")}/results.json`);
    });
});
