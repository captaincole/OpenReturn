/* Documents without a window: files are read and stored, whatever screen is open. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { settleInterruptedRuns } from "../../../src/core/interruptedRuns";
import { documentsScreen } from "../../../src/viewModels/documentsScreen";
import { openTestApp, type TestApp } from "../support/appModel";

let app: TestApp;
beforeEach(async () => {
  app = await openTestApp();
});

function open(profile: "you" | "demo" = "you") {
  const { state, actions } = documentsScreen(app.model, profile);
  const close = state.subscribe(() => {});
  const results = () =>
    Object.fromEntries(
      state.get().groups.flatMap(({ rows }) => rows.map((row) => [row.filename, row.result])),
    );
  return { state, actions, close, results };
}

const picture = (name: string) => new File([name], name, { type: "image/png" });
const nextAnswer = async () => {
  await vi.waitFor(() => expect(app.answers.length).toBeGreaterThan(0));
  return app.answers.shift()!;
};
const findsNothing = async () => {
  const answer = await nextAnswer();
  answer.calls("describe_document", { forms: [] });
  answer.end();
};

describe("Documents", () => {
  it("goes on with every file while the person is on another screen", async () => {
    const first = open();
    first.actions.add([picture("a.png"), picture("b.png"), picture("notes.txt")]);
    await vi.waitFor(() => expect(first.state.get().work?.words).toBe("Analyzing 1 of 2: a.png"));
    first.close();
    await findsNothing();

    const back = open();
    await vi.waitFor(() => expect(back.state.get().work?.words).toBe("Analyzing 2 of 2: b.png"));
    expect(back.state.get().work?.startedAt).toBeGreaterThan(0);
    await vi.waitFor(() =>
      expect(back.results()).toEqual({ "a.png": "not used", "b.png": "reading" }),
    );
    await findsNothing();
    await vi.waitFor(() => expect(back.state.get().work).toBeNull());
    expect(back.results()).toEqual({ "a.png": "not used", "b.png": "not used" });
    expect(back.state.get().notice).toBe("2 added · 1 skipped (not a PDF or a picture)");
  });

  it("puts a file that is added during an analysis in line", async () => {
    const { state, actions } = open();
    actions.add([picture("a.png")]);
    await vi.waitFor(() => expect(app.answers).toHaveLength(1));
    actions.add([picture("b.png")]);
    await vi.waitFor(() => expect(state.get().groups[0].rows).toHaveLength(2));
    expect(app.answers).toHaveLength(1);
    await findsNothing();
    await vi.waitFor(() => expect(state.get().work?.words).toBe("Analyzing 2 of 2: b.png"));
    await findsNothing();
    await vi.waitFor(() => expect(state.get().work).toBeNull());
  });

  it("keeps the work and the files of the demo user apart", async () => {
    const demo = open("demo");
    const { actions, state } = open();
    actions.add([picture("mine.png")]);
    await vi.waitFor(() => expect(state.get().work?.startedAt).toBeGreaterThan(0));
    expect(demo.state.get()).toMatchObject({ work: null, groups: [], canAnalyze: true });
  });

  it("stores the files with no model, and says what they wait for", async () => {
    app.model.connection.set({ cadeModel: null, ready: false, canonReady: false });
    const { state, actions, results } = open();
    actions.add([picture("a.png")]);
    await vi.waitFor(() => expect(results()).toEqual({ "a.png": "new" }));
    expect(state.get()).toMatchObject({ needsModel: true, canAnalyze: false, notAnalyzed: 0 });
    app.model.connection.update((now) => ({ ...now, ready: true }));
    expect(state.get()).toMatchObject({ needsModel: false, notAnalyzed: 1 });
  });

  it("says why when the files cannot be read, and can take others after that", async () => {
    const { state, actions, results } = open();
    actions.add(Promise.reject(new Error("the folder is gone")));
    await vi.waitFor(() =>
      expect(state.get().notice).toBe("The files were not added: the folder is gone"),
    );
    actions.add([picture("a.png")]);
    await vi.waitFor(() => expect(results()).toEqual({ "a.png": "reading" }));
  });

  it("removes a file", async () => {
    app.model.connection.update((now) => ({ ...now, ready: false }));
    const { state, actions, results } = open();
    actions.add([picture("a.png")]);
    await vi.waitFor(() => expect(results()).toEqual({ "a.png": "new" }));
    actions.remove(state.get().groups[0].rows[0].id);
    await vi.waitFor(() => expect(state.get().groups).toEqual([]));
  });

  it("can analyze a file again that was being read when the app closed", async () => {
    const { actions, results, state } = open();
    actions.add([picture("a.png")]);
    await vi.waitFor(() => expect(results()).toEqual({ "a.png": "reading" }));
    await settleInterruptedRuns();
    await vi.waitFor(() => expect(results()).toEqual({ "a.png": "failed" }));
    expect(state.get().groups[0].rows[0].error).toBe("The app closed before this finished.");
  });
});
