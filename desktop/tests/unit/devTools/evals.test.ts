/* The evals without a model: their options, their documents, their scores and their runs. */
import { existsSync } from "node:fs";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { optionsFromArgs } from "../../../evals/cli/options";
import { loadIngestCases, type IngestCase } from "../../../evals/ingest/cases";
import { scoreDoc } from "../../../evals/ingest/score";
import { modelsToRun } from "../../../evals/lib/models";
import { PRIOR_YEAR_CASES } from "../../../evals/prior-year/cases";
import { scoreCase } from "../../../evals/prior-year/score";
import { EVALS, latestRun, listRuns, startRun, stopRun } from "../../../evals/runs";
import { scoreOf, type EvalCase, type EvalRow } from "../../../evals/types";
import { connectCade, readingRegistry } from "../../../src/core/cade";
import { FilingStore } from "../../../src/core/filingStore";
import type { DesktopKernel } from "../../../src/kernel/types";
import { createSqliteKernel } from "../support/sqliteKernel";

const ids = (args: Parameters<typeof modelsToRun>[0]) => modelsToRun(args).map((model) => model.id);
const fileOf = (path: string) =>
  new URL(
    `../../../../engine/tests/${path.startsWith("scenarios/") ? "" : "scenarios/"}${path}`,
    import.meta.url,
  );

describe("the models of a command", () => {
  it("is Gemini Helium alone in short runs with no second machine, and never a local model with no address", () => {
    expect(ids({ full: false, ids: [] })).toEqual(["google/gemini-helium"]);
    expect(ids({ full: true, ids: [] })).toEqual([
      "google/gemini-helium",
      "anthropic/claude-haiku-5-5",
    ]);
    expect(() => ids({ full: false, ids: ["ollama/gemma4:31b"] })).toThrow("EVAL_PC_OLLAMA_URL");
    expect(() => ids({ full: false, ids: ["gpt-2"] })).toThrow("Unknown model");
  });

  it("reads a document five times with a local model in a full run, and twice with a cloud model", () => {
    const runs = modelsToRun({ full: true, ids: [], ollamaUrl: "http://pc/v1" });
    expect(runs.map((model) => model.runs)).toEqual([2, 2, 5, 5, 5]);
  });

  it("reads the options", () => {
    const args = ["ingest", "--full", "--runs=3", "--only=alex", "--out=x"];
    const options = optionsFromArgs(args, () => "default");
    expect(options).toMatchObject({ evalId: "ingest", scope: "full", filter: "alex", outDir: "x" });
    expect(options.publish).toBe(false);
    expect(options.models[0].runs).toBe(3);
  });
});

describe("the documents", () => {
  let cases: IngestCase[];
  /* It loads many scenarios of the engine, which takes seconds on a busy computer. */
  beforeAll(async () => {
    cases = await loadIngestCases("full");
  }, 120_000);

  it("are all there, each with the values it holds", async () => {
    expect(cases).toHaveLength(61);
    expect(cases.filter((one) => !existsSync(fileOf(one.path)))).toEqual([]);
    expect(await loadIngestCases("short")).toHaveLength(23);
  });

  it("score 1 when every value is right, and less for a wrong one", () => {
    const [w2] = cases;
    expect(scoreDoc(w2.expected, w2.expected).score).toBe(1);
    const wrong = w2.expected.map((fact) => ({
      ...fact,
      value: { ...(fact.value as object), box1: 1 },
    }));
    expect(scoreDoc(w2.expected, wrong).score).toBeLessThan(1);
    expect(scoreDoc(w2.expected, []).score).toBe(0);
  });
});

describe("the filed returns", () => {
  it("has the PDF of each return that we made", () => {
    const ours = PRIOR_YEAR_CASES.flatMap((one) => one.pdfPaths).filter(
      (path) => !path.startsWith("scans/"),
    );
    expect(ours.length).toBeGreaterThan(10);
    expect(ours.filter((path) => !existsSync(fileOf(path)))).toEqual([]);
  });

  it("counts a wrong line and a line that was not read", () => {
    const alex = PRIOR_YEAR_CASES.find((one) => one.id === "alex-smoke")!;
    const lines = { line1z: 79_000, line9: 1 };
    const facts = [{ key: "prior_year_return.form_1040", value: { returnYear: 2025, lines } }];
    const checks = scoreCase(alex, facts, new Map(), []);
    const okOf = (field: string) => checks.find((check) => check.field === field)?.ok;
    expect(["returnYear", "1040.line1z", "1040.line9", "1040.line24"].map(okOf)).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});

describe("the tools of a reading", () => {
  it("are the ingest tools, loaded on demand, and no tool that records other facts", () => {
    const registry = readingRegistry();
    expect(registry.getTool("ingest-w2-structured")?.lazy).toBe(true);
    expect(registry.getTool("record-tax-facts")).toBeUndefined();
    expect(registry.listSkills().length).toBeGreaterThan(25);
  });
});

describe("a run", () => {
  const row = (id: string, share: number | null): EvalRow => ({
    id,
    name: id,
    share,
    seconds: 1,
    wrong: [],
    detail: null,
  });
  const caseThat = (id: string, run: EvalCase["run"]): EvalCase => ({ id, name: id, run });
  const start = (kernel: DesktopKernel) =>
    startRun({
      kernel,
      model: { provider: "anthropic", model: "test" },
      evalId: "ingest",
      scope: "short",
    });
  let kernel: DesktopKernel;

  beforeEach(async () => {
    kernel ??= await createSqliteKernel();
    await connectCade(kernel);
    vi.restoreAllMocks();
  });
  const withCases = (cases: EvalCase[]) => vi.spyOn(EVALS[0], "load").mockResolvedValue(cases);

  /* First: the tables are made once for each start of the app. */
  it("moves from the database of the returns, where older versions kept it", async () => {
    await kernel.db.execute(`CREATE TABLE main.eval_runs (id TEXT PRIMARY KEY, eval_id TEXT,
      model TEXT, scope TEXT, status TEXT, total INTEGER, duration_ms INTEGER, error TEXT, started_at TEXT)`);
    await kernel.db.execute(
      `CREATE TABLE main.eval_rows (run_id TEXT, position INTEGER, row_json TEXT)`,
    );
    await kernel.db.execute(
      `INSERT INTO main.eval_runs VALUES ('old', 'prior-year', 'm', 'short', 'completed', 1, 5, NULL, '2026')`,
    );
    await kernel.db.execute(`INSERT INTO main.eval_rows VALUES ('old', 0, ?)`, [
      JSON.stringify(row("one", 1)),
    ]);
    const [run] = await listRuns(kernel.db, "prior-year");
    expect(run).toMatchObject({ id: "old", rows: [{ id: "one" }] });
    const left = await kernel.db.query(
      `SELECT name FROM main.sqlite_master WHERE name LIKE 'eval%'`,
    );
    expect(left).toEqual([]);
  });

  it("is stored with each document, and scores only what was recorded", async () => {
    withCases([
      caseThat("one", async () => row("one", 1)),
      caseThat("two", async () => row("two", 0.5)),
      caseThat("three", async () => row("three", null)),
    ]);
    await start(kernel);
    const [run] = await listRuns(kernel.db, "ingest");
    expect(run).toMatchObject({ status: "completed", total: 3, model: "anthropic/test" });
    expect(scoreOf(run.rows)).toEqual({ mean: 0.75, perfect: 1, read: 2, notRead: 1 });
  });

  it("stops after the document that is being read, and lets no second run start", async () => {
    withCases([
      caseThat("one", async () => {
        await expect(start(kernel)).rejects.toThrow("An eval is running");
        stopRun();
        return row("one", 1);
      }),
      caseThat("two", async () => row("two", 1)),
    ]);
    expect(await start(kernel)).toMatchObject({ status: "stopped", rows: [{ id: "one" }] });
  });

  it("keeps what it has when the app breaks", async () => {
    withCases([
      caseThat("one", async () => row("one", 1)),
      caseThat("two", async () => {
        throw new Error("no such file");
      }),
    ]);
    expect(await start(kernel)).toMatchObject({ status: "failed", error: "no such file" });
    expect(latestRun.get()?.rows).toHaveLength(1);
  });

  it("shows none of its returns in the app, and leaves none behind", async () => {
    const store = new FilingStore(kernel);
    const own = await store.createFiling(2025, "Mine");
    await store.createFiling(2025, "Eval", "eval");
    expect((await store.listFilings()).map((filing) => filing.id)).toEqual([own.id]);
    await store.deleteEvalReturns();
    expect(await kernel.db.query("SELECT id FROM filings")).toEqual([{ id: own.id }]);
  });
});
