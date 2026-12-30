/* The Evals screen: the results that the project committed, a person's own runs, and the model of the next one. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EvalRun } from "../../../evals/types";
import type { ModelConfig } from "../../../src/core/llm";
import type { KeySource, ProviderId } from "../../../src/kernel/types";
import { evalsScreen } from "../../../src/viewModels/evalsScreen";
import { createNavigation } from "../../../src/viewModels/navigation";
import { openTestApp, type TestApp } from "../support/appModel";

const { started, stored } = vi.hoisted(() => ({
  started: [] as { model: ModelConfig; evalId: string }[],
  stored: [] as EvalRun[],
}));
vi.mock("../../../evals/runs", async (original) => ({
  ...(await original<typeof import("../../../evals/runs")>()),
  listRuns: async (_db: unknown, evalId: string) => stored.filter((run) => run.evalId === evalId),
  startRun: async (options: { model: ModelConfig; evalId: string }) => void started.push(options),
}));

let app: TestApp;
let keys: ProviderId[];

beforeEach(async () => {
  started.length = 0;
  stored.length = 0;
  keys = ["anthropic"];
  app = await openTestApp();
  Object.assign(app.model.kernel.keychain, {
    keySource: async (provider: ProviderId): Promise<KeySource> =>
      keys.includes(provider) ? "keychain" : "none",
  });
  await app.model.appSettings.load();
});

function open() {
  const nav = createNavigation();
  const { state, actions } = evalsScreen(app.model, nav);
  state.subscribe(() => {});
  return { nav, state, actions };
}

const ownRun = (id: string, startedAt: string): EvalRun => ({
  id,
  evalId: "ingest",
  model: "test/model",
  scope: "short",
  status: "completed",
  startedAt,
  durationMs: 0,
  total: 0,
  rows: [],
  current: null,
  currentSince: null,
  error: null,
});

describe("the Evals screen", () => {
  it("has a dated result of each eval before the person ran one", () => {
    for (const { runs } of open().state.get().evals) {
      expect(runs.length).toBeGreaterThan(0);
      expect(runs[0]).toMatchObject({ published: true, status: "completed" });
      expect(Date.parse(runs[0].startedAt)).toBeGreaterThan(0);
      expect(runs[0].rows).toHaveLength(runs[0].total);
    }
  });

  it("puts the newest run first, the person's own or the project's", async () => {
    stored.push(ownRun("older", "2001-01-01T00:00:00Z"), ownRun("newer", "2099-01-01T00:00:00Z"));
    const { state } = open();
    const ids = () => state.get().evals[0].runs.map((run) => run.id);
    await vi.waitFor(() => expect(ids().at(0)).toBe("newer"));
    expect(ids().at(-1)).toBe("older");
    expect(ids()[1]).toContain("published");
  });

  it("has one result for each model, its last one, and the best model first", async () => {
    const row = { id: "a", name: "W-2 · a", share: 0.5, seconds: 1, wrong: [], detail: null };
    const read = { rows: [row, { ...row, name: "W-2 · a · time 2" }], total: 2 };
    stored.push(
      { ...ownRun("old", "2098-01-01T00:00:00Z"), ...read },
      { ...ownRun("last", "2099-01-01T00:00:00Z"), ...read },
      { ...ownRun("nothing read", "2099-02-01T00:00:00Z"), status: "failed" },
    );
    const { state, actions } = open();
    const models = () => state.get().evals[0].models;
    await vi.waitFor(() => expect(models().map(({ run }) => run.id)).toContain("last"));
    expect(new Set(models().map(({ run }) => run.model)).size).toBe(models().length);
    expect(models().find(({ run }) => run.id === "last")).toMatchObject({
      mean: 0.5,
      documents: "1 document, 2 times each",
    });
    expect(models()[0].title).toBe("Claude Haiku 5.5");
    const means = models().map(({ mean }) => mean ?? -1);
    expect(means).toEqual([...means].sort((left, right) => right - left));

    /* A card opens its own run, not the newest one. */
    actions.open("ingest", "last");
    expect(state.get().shown?.id).toBe("last");
  });

  it("starts a run with the connected model that the person chose", async () => {
    const { state, actions } = open();
    expect(state.get().model).toBe("anthropic/claude-haiku-5-5");
    expect(state.get().models.every((name) => name.startsWith("anthropic/"))).toBe(true);
    keys.push("openai");
    await app.model.appSettings.load();
    expect(state.get().models).toContain("openai/gpt-4.1");
    actions.open("ingest");
    actions.useModel("openai/gpt-4.1");
    actions.start("short");
    expect(started).toMatchObject([
      { evalId: "ingest", model: { provider: "openai", model: "gpt-4.1" } },
    ]);
  });

  it("starts nothing when no model is connected", async () => {
    keys = [];
    await app.model.appSettings.load();
    const { state, actions } = open();
    expect(state.get()).toMatchObject({ models: [], model: null });
    actions.open("ingest");
    actions.start("short");
    expect(started).toEqual([]);
  });
});
