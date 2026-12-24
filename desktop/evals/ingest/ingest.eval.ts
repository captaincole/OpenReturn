/*
 * Runs the ingest eval in the app's window: each document of the scenarios, read by each model.
 * run.ts starts it and passes the options. It writes results.json after each document, so a
 * run that stops keeps what it has.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { openApp } from "../../e2e/support/app.ts";
import { desktopDir } from "../../e2e/support/paths.ts";
import type { EvalModel } from "../lib/models.ts";
import { evalOptions } from "../lib/start.ts";
import { configOf, connect, runInPage } from "../lib/window.ts";
import { loadCases, type IngestCase } from "./cases.ts";
import type { IngestOptions } from "./options.ts";
import type { Reading } from "./reading.ts";
import { publishReport, type IngestResult } from "./report.ts";
import { scoreDoc } from "./score.ts";

const READ_MS = 20 * 60_000; // one document on a slow local model

const readInPage = (model: EvalModel, testCase: IngestCase) =>
  runInPage<Reading>({
    module: "/evals/ingest/inPage.ts",
    name: "readDocument",
    input: { model: configOf(model), filename: basename(testCase.pdf) },
    file: readFileSync(testCase.pdf),
    what: testCase.doc,
    timeoutMs: READ_MS,
  });

/* As in the report: a run that recorded nothing is counted, and not scored. */
const wasRead = (result: IngestResult) => !result.error && result.toolCalls.length > 0;

describe("the ingest eval", () => {
  const { tier, models, docFilter, outDir } = evalOptions<IngestOptions>();
  const results: IngestResult[] = [];
  let disconnect: (() => Promise<void>) | undefined;

  before(async () => {
    await openApp();
    mkdirSync(outDir, { recursive: true });
  });
  afterEach(() => disconnect?.());

  for (const model of models)
    it(`${model.label} reads each document`, async () => {
      disconnect = await connect(model);
      /* A name can be any document's, also one that the lite tier leaves out. */
      const cases = (await loadCases(docFilter ? "full" : tier)).filter(
        (testCase) => !docFilter || testCase.doc.includes(docFilter),
      );
      if (cases.length === 0) throw new Error(`No document matches "${docFilter}".`);
      const mine = () => results.filter((result) => result.model === model.label);
      for (const testCase of cases)
        for (let run = 1; run <= model.runs; run++) {
          const { facts, ...reading } = await readInPage(model, testCase);
          const score = scoreDoc(testCase.expected, facts);
          const result = {
            model: model.label,
            doc: testCase.doc,
            type: testCase.type,
            run,
            score,
            ...reading,
          };
          const shown = wasRead(result) ? score.score.toFixed(2) : (reading.error ?? "not read");
          console.log(`${model.label}  ${testCase.doc} #${run}: ${shown}`);
          results.push(result);
          const file = join(outDir, "results.json");
          writeFileSync(file, JSON.stringify({ tier, models, results }, null, 2));
        }
      const read = mine().filter(wasRead);
      const mean = read.reduce((sum, result) => sum + result.score.score, 0) / read.length;
      const perfect = read.filter((result) => result.score.score === 1).length;
      console.log(
        `${model.label}: ${(mean * 100).toFixed(1)}% of the values, ${perfect} of ${read.length} runs perfect, ${mine().length - read.length} not read`,
      );
      /* Published after each model, so a long run shows results early. */
      if (tier === "full" && !docFilter)
        console.log(`Report: ${publishReport([{ tier, models, results }])}`);
      console.log(`Results: ${outDir.replace(`${desktopDir}/`, "desktop/")}/results.json`);
    });
});
