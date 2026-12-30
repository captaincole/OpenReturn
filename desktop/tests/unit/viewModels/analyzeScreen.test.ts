/* Analyze a Return without a window: a reading and an answer belong to their own return. */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DocumentShelf, FILED_RETURN_READER } from "../../../src/core/documentShelf";
import { analyzeScreen } from "../../../src/viewModels/analyzeScreen";
import { openTestApp, type TestApp } from "../support/appModel";

type Read = typeof import("../../../src/core/documentAnalysis").analyzeAsFiledReturn;
const readings: Array<{ filename: string; end(): Promise<void> }> = [];

/* The model reads a file when the test says so. The reading itself has tests of its own. */
vi.mock("../../../src/core/documentAnalysis", async (original) => ({
  ...(await original<typeof import("../../../src/core/documentAnalysis")>()),
  analyzeAsFiledReturn: (({ shelf, document }) =>
    new Promise<void>((resolve) => {
      const input = { returnYear: 2024, facts: [], warnings: [] };
      const reading = { label: "Return", issuer: "", taxYear: 2024, input, problem: null };
      readings.push({
        filename: document.filename,
        async end() {
          await shelf.replaceReadings(document.id, [{ ...reading, toolName: FILED_RETURN_READER }]);
          resolve();
        },
      });
    })) satisfies Read,
}));

/* The address of a form is a path of the repository here, and not one of a server. */
vi.stubGlobal("fetch", async (url: string) => {
  const path = resolve(__dirname, "../../../..", `.${url.slice(url.indexOf("/engine/"))}`);
  return new Response(new Uint8Array(await readFile(path)));
});

let app: TestApp;
beforeEach(async () => {
  app = await openTestApp();
  readings.length = 0;
});

function open() {
  const { state, actions } = analyzeScreen(app.model, "you");
  const close = state.subscribe(() => {});
  const said = () => state.get().open?.messages.map((message) => message.content);
  return { state, actions, close, said };
}

const pdf = (name: string) => new File([name], name, { type: "application/pdf" });
const nextReading = async () => {
  await vi.waitFor(() => expect(readings.length).toBeGreaterThan(0));
  return readings.shift()!;
};
const nextAnswer = async () => {
  await vi.waitFor(() => expect(app.answers.length).toBeGreaterThan(0));
  return app.answers.shift()!;
};

/* Two returns that were read, the second one open. */
async function withTwoReturns() {
  const screen = open();
  for (const name of ["first.pdf", "second.pdf"]) {
    screen.actions.add(pdf(name));
    await (await nextReading()).end();
    await vi.waitFor(() =>
      expect(screen.state.get().open).toMatchObject({ filename: name, result: "ready" }),
    );
  }
  const idOf = (name: string) =>
    screen.state.get().returns.find((one) => one.filename === name)!.id;
  return { ...screen, first: idOf("first.pdf"), second: idOf("second.pdf") };
}

describe("Analyze a Return", () => {
  it("opens an added return, and goes on reading it while the person is elsewhere", async () => {
    const before = open();
    before.actions.add(pdf("mine.pdf"));
    await vi.waitFor(() =>
      expect(before.state.get().open).toMatchObject({ filename: "mine.pdf", result: "reading" }),
    );
    before.close();
    const back = open();
    await vi.waitFor(() => expect(back.state.get().returns[0]?.result).toBe("reading"));
    expect(back.state.get().working).toContain("Reading mine.pdf");
    await (await nextReading()).end();
    await vi.waitFor(() => expect(back.state.get().returns[0].result).toBe("ready"));
    expect(back.state.get().working).toBeNull();
  });

  it("reads a published return, and opens the same one the second time", async () => {
    const { state, actions } = open();
    const { published } = state.get();
    expect(published.map((one) => one.name)).toEqual([
      "Matt Mahan",
      "Katie Porter",
      "Xavier Becerra",
    ]);
    actions.addPublished(published[1]);
    await (await nextReading()).end();
    const added = { filename: "Katie Porter 2025.pdf", result: "ready" };
    await vi.waitFor(() => expect(state.get().open).toMatchObject(added));
    actions.close();
    actions.addPublished(published[1]);
    await vi.waitFor(() => expect(state.get().open).toMatchObject(added));
    expect(state.get().returns).toHaveLength(1);
    expect(readings).toHaveLength(0);
  });

  it("does not open an added return over one that the person opened since", async () => {
    const { state, actions, first } = await withTwoReturns();
    actions.add(pdf("third.pdf"));
    actions.open(first);
    await nextReading();
    expect(state.get().open?.filename).toBe("first.pdf");
    expect(state.get().returns).toHaveLength(3);
  });

  it("keeps an answer with its own return", async () => {
    const { state, actions, said, first, second } = await withTwoReturns();
    actions.ask("What stands out?");
    const answer = await nextAnswer();
    actions.open(first);
    answer.says("The rental loss.");
    expect(state.get().open).toMatchObject({ filename: "first.pdf", answering: null });
    actions.open(second);
    expect(state.get().open?.answering).toBe("The rental loss.");
    answer.end();
    await vi.waitFor(() => expect(said()).toEqual(["What stands out?", "The rental loss."]));
    actions.open(first);
    expect(said()).toEqual([]);
  });

  it("shows why an answer failed under its own return only", async () => {
    const { state, actions, first, second } = await withTwoReturns();
    actions.ask("Why?");
    const answer = await nextAnswer();
    actions.open(first);
    answer.fail("the model is gone");
    actions.open(second);
    await vi.waitFor(() => expect(state.get().open?.chatProblem).toContain("the model is gone"));
    actions.open(first);
    expect(state.get().open?.chatProblem).toBeNull();
  });

  it("keeps a return where it is while Cade reads it or answers", async () => {
    const { state, actions } = await withTwoReturns();
    actions.ask("Why?");
    expect(state.get().open?.canTakeAway).toBe(false);
    actions.remove();
    expect(state.get().open?.filename).toBe("second.pdf");
    const answer = await nextAnswer();
    answer.says("Because.");
    answer.end();
    await vi.waitFor(() => expect(state.get().open?.canTakeAway).toBe(true));
    actions.readAgain();
    expect(state.get().open).toMatchObject({ canTakeAway: false, result: "reading" });
  });

  it("moves a return to the person's own documents, without its questions", async () => {
    const { state, actions } = await withTwoReturns();
    actions.ask("Why?");
    const answer = await nextAnswer();
    answer.says("Because.");
    answer.end();
    await vi.waitFor(() => expect(state.get().open?.canTakeAway).toBe(true));
    actions.markOwn();
    expect(state.get().open).toBeNull();
    await vi.waitFor(() => expect(state.get().returns).toHaveLength(1));
    const own = await new DocumentShelf(app.model.kernel).listDocuments("you");
    expect(own.map((document) => document.filename)).toEqual(["second.pdf"]);
    const left = await app.model.kernel.db.query("SELECT id FROM study_messages", []);
    expect(left).toEqual([]);
  });
});
