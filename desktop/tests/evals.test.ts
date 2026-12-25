/* The evals without a model: their options, their documents and their scores. */
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { ALL_DOCS, loadCases, type IngestCase } from "../evals/ingest/cases";
import { optionsFromArgs } from "../evals/ingest/options";
import { scoreDoc } from "../evals/ingest/score";
import { modelsToRun } from "../evals/lib/models";
import { loadPriorYearCases } from "../evals/prior-year/cases";
import { scoreCase } from "../evals/prior-year/score";
import { readingRegistry } from "../src/core/cade";

const ids = (args: Parameters<typeof modelsToRun>[0]) => modelsToRun(args).map((model) => model.id);

describe("the models of a run", () => {
  it("is Haiku alone with no second machine, and never a local model with no address", () => {
    expect(ids({ tier: "lite", ids: [] })).toEqual(["anthropic/claude-haiku-5-5"]);
    expect(ids({ tier: "full", ids: [] })).toEqual(["anthropic/claude-haiku-5-5"]);
    expect(() => ids({ tier: "lite", ids: ["ollama/gemma4:31b"] })).toThrow("EVAL_PC_OLLAMA_URL");
    expect(() => ids({ tier: "lite", ids: ["gpt-2"] })).toThrow("Unknown model");
  });

  it("runs a local model five times in the full tier, and a cloud model twice", () => {
    const runs = modelsToRun({ tier: "full", ids: [], ollamaUrl: "http://pc/v1" });
    expect(runs.map((model) => [Boolean(model.url), model.runs])).toEqual([
      [false, 2],
      [true, 5],
      [true, 5],
      [true, 5],
    ]);
  });

  it("reads the options of the command", () => {
    const options = optionsFromArgs(["--full", "--runs=3", "--doc=alex", "--out=x"], "default");
    expect(options).toMatchObject({ tier: "full", docFilter: "alex", outDir: "x" });
    expect(options.models[0].runs).toBe(3);
  });
});

describe("the documents", () => {
  let cases: IngestCase[];
  /* It loads every scenario of the engine, which takes seconds on a busy computer. */
  beforeAll(async () => {
    cases = await loadCases("full");
  }, 120_000);

  it("are all there, each with the values it holds", () => {
    expect(cases).toHaveLength(ALL_DOCS.length);
    expect(cases.filter((testCase) => !existsSync(testCase.pdf))).toEqual([]);
    expect(cases.filter((testCase) => testCase.lite).length).toBeGreaterThan(10);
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

describe("the tools of a reading", () => {
  it("are the ingest tools, loaded on demand, and no tool that records other facts", () => {
    const registry = readingRegistry();
    expect(registry.getTool("ingest-w2-structured")?.lazy).toBe(true);
    expect(registry.getTool("record-tax-facts")).toBeUndefined();
    expect(registry.listSkills().length).toBeGreaterThan(25);
  });
});

describe("the filed returns", () => {
  it("has the PDF of each made-up return, and names a real one that is not here", () => {
    const { cases, missing } = loadPriorYearCases({ tier: "smoke" });
    expect(cases.map((one) => one.id)).toEqual(["alex-smoke", "tcb-us-010-2024"]);
    expect(missing).toEqual([]);
    const all = loadPriorYearCases();
    expect(all.cases.length + all.missing.length).toBe(6);
  });

  it("counts a wrong line and a line that was not read", () => {
    const [alex] = loadPriorYearCases({ caseFilter: "alex" }).cases;
    const facts = [
      {
        key: "prior_year_return.form_1040",
        value: { returnYear: 2025, lines: { line1z: 79_000, line9: 1 } },
      },
    ];
    const checks = scoreCase(alex, facts, new Map(), []);
    const okOf = (field: string) => checks.find((check) => check.field === field)?.ok;
    expect([okOf("returnYear"), okOf("1040.line1z"), okOf("1040.line9")]).toEqual([
      true,
      true,
      false,
    ]);
    expect(okOf("1040.line24")).toBe(false);
  });
});
