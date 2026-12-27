/*
 * Forms & PDFs without a window. The rule for a view model with slow work: begin the work, open
 * something else, end the work, and look where the result is.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FilingRecord } from "../src/core/filingStore";
import { ANSWER_CHANGED } from "../src/core/state/formFills";
import { StateCell } from "../src/core/state/readable";
import { formsScreen } from "../src/viewModels/formsScreen";
import { openTestApp, type TestApp } from "./support/appModel";

const PDF = new Uint8Array([37, 80, 68, 70]);

let app: TestApp;
let filing: FilingRecord;

beforeEach(async () => {
  app = await openTestApp();
  filing = await app.model.store.seedAlexDemoFiling();
});

/* The screen of a return, open until close() is called. */
async function open(shown: FilingRecord, formId = "form-1040") {
  const selectedForm = new StateCell(formId);
  const { state, actions } = formsScreen(app.model, shown, selectedForm);
  const close = state.subscribe(() => {});
  await vi.waitFor(() => expect(state.get().forms.length).toBeGreaterThan(0));
  return { state, actions, selectedForm, close };
}

const nextFill = async () => {
  await vi.waitFor(() => expect(app.fills.length).toBeGreaterThan(0));
  return app.fills.shift()!;
};

const drafts = async (of: FilingRecord) =>
  (await app.model.store.listDocuments(of.id)).map((document) => document.filename);

const answerChanges = () =>
  app.model.store.recordFact(filing.id, 2025, {
    category: "other",
    key: "test.late",
    value: 1,
    sourceNote: "test",
  });

describe("Forms & PDFs", () => {
  it("shows a filled PDF under its own form only", async () => {
    const { state, actions, selectedForm } = await open(filing);
    actions.fill();
    expect(state.get()).toMatchObject({ filling: true, mode: "pdf" });
    const fill = await nextFill();
    selectedForm.set("form-540");
    expect(state.get()).toMatchObject({ filling: false, mode: "lines" });
    fill.end(PDF);
    await vi.waitFor(async () => expect(await drafts(filing)).toEqual(["2025-form-1040.pdf"]));
    expect(state.get()).toMatchObject({ pdf: null, note: null });
    selectedForm.set("form-1040");
    await vi.waitFor(() => expect(state.get().pdf).toBe(PDF));
  });

  it("says in the name of the file when the return is not ready", async () => {
    const { actions } = await open(filing);
    actions.fill();
    (await nextFill()).end(PDF, true);
    await vi.waitFor(async () =>
      expect(await drafts(filing)).toEqual(["2025-form-1040-unfinished.pdf"]),
    );
  });

  it("fills the return where it began, also when the screen shows another one", async () => {
    const other = await app.model.store.seedAlexDemoFiling();
    const first = await open(filing);
    first.actions.fill();
    first.close();
    const second = await open(other);
    const fill = await nextFill();
    expect(fill.about).toBe(`${filing.id} form-1040`);
    fill.end(PDF);
    await vi.waitFor(async () => expect(await drafts(filing)).toHaveLength(1));
    expect(await drafts(other)).toHaveLength(0);
    expect(second.state.get().pdf).toBeNull();
    const again = await open(filing);
    await vi.waitFor(() => expect(again.state.get().pdf).toBe(PDF));
  });

  it("keeps no PDF of answers that changed while it was filled, and says so", async () => {
    const { state, actions } = await open(filing);
    actions.fill();
    const fill = await nextFill();
    await answerChanges();
    fill.end(PDF);
    await vi.waitFor(() => expect(state.get().filling).toBe(false));
    expect(state.get()).toMatchObject({ pdf: null, note: ANSWER_CHANGED });
    expect(await drafts(filing)).toHaveLength(0);
  });

  it("takes a PDF off the screen when an answer changes after it", async () => {
    const { state, actions } = await open(filing);
    actions.fill();
    (await nextFill()).end(PDF);
    await vi.waitFor(() => expect(state.get().pdf).toBe(PDF));
    await answerChanges();
    await vi.waitFor(() => expect(state.get()).toMatchObject({ pdf: null, note: null }));
  });

  it("says why a form was not filled, and can fill it again", async () => {
    const { state, actions } = await open(filing);
    actions.fill();
    (await nextFill()).fail("no blank form");
    await vi.waitFor(() => expect(state.get().filling).toBe(false));
    expect(state.get().note).toBe("Render error: no blank form");
    actions.fill();
    (await nextFill()).end(PDF);
    await vi.waitFor(() => expect(state.get().pdf).toBe(PDF));
  });

  it("keeps nothing of a return that is deleted during the fill", async () => {
    const { actions } = await open(filing);
    actions.fill();
    const fill = await nextFill();
    await app.model.deleteReturn(filing);
    fill.end(PDF);
    await vi.waitFor(() => expect(app.model.fills.of(filing.id).get()).toEqual({}));
    expect(await drafts(filing)).toHaveLength(0);
  });
});
