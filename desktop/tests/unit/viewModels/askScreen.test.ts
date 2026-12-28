/* Ask the Tax Code without a window: an answer is found under its own question. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setCanonTools } from "../../../../cade/src/canon/client";
import { StateCell } from "../../../src/core/state/readable";
import { askScreen } from "../../../src/viewModels/askScreen";
import { openTestApp, type TestApp } from "../support/appModel";

let app: TestApp;
let asked: Array<{ input: unknown; answers(words: string): void }>;

beforeEach(async () => {
  app = await openTestApp();
  asked = [];
  setCanonTools({
    run_ask: (input) =>
      new Promise((resolve) => {
        const answers = (answer: string) =>
          resolve({
            status: "ok",
            answer,
            coverage: "covered",
            citations: [],
            missingDocuments: [],
            conflicts: [],
            log: { steps: [] },
          });
        asked.push({ input, answers });
      }),
  });
});

function open(thread = new StateCell<string | null>(null)) {
  const { state, actions } = askScreen(app.model, thread);
  const close = state.subscribe(() => {});
  const ask = (question: string) => {
    actions.write(question);
    actions.ask();
  };
  const answers = () => state.get().turns.map((turn) => turn.answer);
  return { thread, state, actions, close, ask, answers };
}

const canonGetsQuestion = (count: number) => vi.waitFor(() => expect(asked).toHaveLength(count));

describe("Ask the Tax Code", () => {
  it("opens a new question at once, and shows its answer to a person who left", async () => {
    const first = open();
    first.ask("What is the standard deduction?");
    expect(first.thread.get()).not.toBeNull();
    expect(first.state.get()).toMatchObject({
      isOpen: true,
      busy: true,
      draft: "",
      running: { question: "What is the standard deduction?" },
    });
    first.close();
    await canonGetsQuestion(1);
    asked[0].answers("$15,750.");

    const back = open(first.thread);
    await vi.waitFor(() => expect(back.answers()).toEqual(["$15,750."]));
    await vi.waitFor(() => expect(back.state.get().running).toBeNull());
    expect(back.state.get().threads).toHaveLength(1);
  });

  it("shows an answer under its own question, not under the one that was opened since", async () => {
    const { state, actions, ask, answers, thread } = open();
    ask("The first question");
    const firstThread = thread.get()!;
    await canonGetsQuestion(1);
    asked[0].answers("The first answer");
    await vi.waitFor(() => expect(answers()).toEqual(["The first answer"]));
    await vi.waitFor(() => expect(state.get().busy).toBe(false));

    actions.startNew();
    ask("The second question");
    await canonGetsQuestion(2);
    actions.open(firstThread);
    expect(state.get()).toMatchObject({ running: null, busy: true });
    asked[1].answers("The second answer");
    await vi.waitFor(() => expect(state.get().busy).toBe(false));
    expect(thread.get()).toBe(firstThread);
    expect(answers()).toEqual(["The first answer"]);
  });

  it("asks one question at a time, and keeps the words of the next one", async () => {
    const { state, ask, actions } = open();
    ask("One");
    await canonGetsQuestion(1);
    actions.startNew();
    ask("Two");
    expect(state.get()).toMatchObject({ draft: "Two", isOpen: false });
    expect(asked).toHaveLength(1);
  });

  it("goes on with a thread, and shows a question or its answer, never both", async () => {
    const { state, ask, answers } = open();
    ask("One");
    await canonGetsQuestion(1);
    const seen = new Set<string>();
    const look = () => {
      const { running, turns } = state.get();
      seen.add([running?.question, ...turns.map((turn) => turn.question)].join("|"));
    };
    state.subscribe(look);
    asked[0].answers("First");
    await vi.waitFor(() => expect(state.get().busy).toBe(false));
    expect([...seen].filter((shown) => shown === "One|One")).toEqual([]);
    ask("And for 2024?");
    await canonGetsQuestion(2);
    expect(asked[1].input).toMatchObject({ history: [{ question: "One", answer: "First" }] });
    asked[1].answers("Second");
    await vi.waitFor(() => expect(answers()).toEqual(["First", "Second"]));
  });

  it("searches what the switches say, and everything when both are off", async () => {
    const { actions, ask, state } = open();
    actions.searchCalifornia(false);
    ask("Federal only");
    await canonGetsQuestion(1);
    expect(asked[0].input).toMatchObject({ jurisdictions: ["federal"] });
    asked[0].answers("Yes");
    await vi.waitFor(() => expect(state.get().busy).toBe(false));
    actions.searchFederal(false);
    ask("Both off");
    await canonGetsQuestion(2);
    expect(asked[1].input).toMatchObject({ jurisdictions: ["federal", "CA"] });
  });

  it("does not ask before Canon is ready", () => {
    app.model.connection.update((now) => ({ ...now, canonReady: false }));
    const { ask, state } = open();
    ask("Too early");
    expect(state.get()).toMatchObject({ busy: false, draft: "Too early", isOpen: false });
  });
});
