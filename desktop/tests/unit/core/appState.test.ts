/* The state that outlives the screens: cells, what a write announces, and each return's own. */
import { describe, expect, it, vi } from "vitest";
import { writtenTable } from "../../../src/core/state/databaseWrites";
import { derived, StateCell } from "../../../src/core/state/readable";
import { openTestApp } from "../support/appModel";

describe("a state cell", () => {
  it("tells its readers of a change, and nobody of a value that stays the same", () => {
    const cell = new StateCell(1);
    const reader = vi.fn();
    const stop = cell.subscribe(reader);
    cell.set(1);
    cell.set(2);
    stop();
    cell.set(3);
    expect(reader).toHaveBeenCalledTimes(1);
  });

  it("reads its value again when a first reader comes", () => {
    const onWatched = vi.fn();
    const cell = new StateCell(1, onWatched);
    const stops = [cell.subscribe(() => {}), cell.subscribe(() => {})];
    expect(onWatched).toHaveBeenCalledTimes(1);
    stops.forEach((stop) => stop());
    cell.subscribe(() => {});
    expect(onWatched).toHaveBeenCalledTimes(2);
  });

  it("gives the same derived object until a source changes", () => {
    const left = new StateCell(1);
    const right = new StateCell(2);
    const both = derived([left, right], (one, two) => ({ sum: one + two }));
    const before = both.get();
    expect(both.get()).toBe(before);
    right.set(5);
    expect(both.get()).toEqual({ sum: 6 });
  });
});

describe("the table a statement writes", () => {
  it.each([
    ["INSERT INTO tax_facts (id) VALUES (?)", "tax_facts"],
    ["\n  insert or replace into open_questions(id) VALUES (?)", "open_questions"],
    ["REPLACE INTO filings VALUES (?)", "filings"],
    ['UPDATE "ai_decisions" SET verdict = ?', "ai_decisions"],
    ["UPDATE OR IGNORE requested_actions SET status = ?", "requested_actions"],
    ["DELETE FROM user_documents WHERE id = ?", "user_documents"],
    ["INSERT INTO evals.eval_runs (id) VALUES (?)", "evals.eval_runs"],
    ["SELECT * FROM tax_facts", null],
    ["CREATE TABLE tax_facts (id TEXT)", null],
  ])("%s", (sql, table) => {
    expect(writtenTable(sql)).toBe(table);
  });
});

describe("the state of a return", () => {
  const wages = (value: number) => ({
    category: "wages",
    key: "wages.note",
    value,
    sourceNote: "test",
  });

  it("follows each write of the return on the screen, with nobody asking for it", async () => {
    const { model } = await openTestApp();
    const filing = await model.store.createFiling(2025, "Mine");
    const state = model.returns.of(filing);
    state.subscribe(() => {});
    await vi.waitFor(() => expect(state.get().summary?.filingId).toBe(filing.id));
    await model.store.recordFact(filing.id, 2025, wages(1));
    await vi.waitFor(() => expect(state.get().facts).toHaveLength(1));
    await model.store.recordFact(filing.id, 2025, wages(2));
    await vi.waitFor(() => expect(state.get().facts.length).toBe(2));
  });

  it("keeps two returns apart when both are read at the same time", async () => {
    const { model } = await openTestApp();
    const first = await model.store.createFiling(2025, "First");
    const second = await model.store.createFiling(2025, "Second");
    await model.store.recordFact(first.id, 2025, wages(1));
    await Promise.all([model.returns.refresh(first), model.returns.refresh(second)]);
    expect(model.returns.of(first).get().facts).toHaveLength(1);
    expect(model.returns.of(second).get().facts).toHaveLength(0);
    expect(model.returns.of(first).get().summary?.filingId).toBe(first.id);
    expect(model.returns.of(second).get().summary?.filingId).toBe(second.id);
  });

  it("knows nothing of a deleted return, also when it was being read", async () => {
    const { model } = await openTestApp();
    const filing = await model.store.createFiling(2025, "Gone");
    await model.store.recordFact(filing.id, 2025, wages(1));
    const reading = model.returns.refresh(filing);
    await model.deleteReturn(filing);
    await reading;
    expect(model.returns.of(filing).get().facts).toHaveLength(0);
  });
});
