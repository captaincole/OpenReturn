/* A conversation with Cade without a window: a turn goes on, whatever screen is open. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FilingRecord } from "../../../src/core/filingStore";
import { chatScreen } from "../../../src/viewModels/chatScreen";
import { openTestApp, type TestApp } from "../support/appModel";

let app: TestApp;
let filing: FilingRecord;

beforeEach(async () => {
  app = await openTestApp();
  filing = await app.model.store.createFiling(2025, "Mine");
});

function open(conversation: "return" | "deductions" = "return", shown = filing) {
  const { state, actions } = chatScreen(app.model, shown, conversation);
  const close = state.subscribe(() => {});
  const said = () => state.get().messages.map((message) => message.content);
  return { state, actions, close, said };
}

const nextAnswer = async () => {
  await vi.waitFor(() => expect(app.answers.length).toBeGreaterThan(0));
  return app.answers.shift()!;
};

describe("a conversation with Cade", () => {
  it("shows the words of a running turn to a person who left and came back", async () => {
    const first = open();
    first.actions.write("What is missing?");
    first.actions.submit();
    expect(first.state.get()).toMatchObject({ busy: true, input: "" });
    first.close();
    const answer = await nextAnswer();
    answer.says("Your W-2");

    const back = open();
    await vi.waitFor(() => expect(back.said()).toEqual(["What is missing?", "Your W-2"]));
    expect(back.state.get().busy).toBe(true);
    answer.says(" is missing.");
    answer.end();
    await vi.waitFor(() => expect(back.state.get().busy).toBe(false));
    expect(back.said()).toEqual(["What is missing?", "Your W-2 is missing."]);
  });

  it("keeps the two conversations and the returns apart", async () => {
    const other = await app.model.store.createFiling(2025, "Other");
    const screens = [open("deductions"), open("return", other)];
    const { actions, state } = open();
    actions.write("For the return only");
    for (const screen of screens) expect(screen.state.get().input).toBe("");
    actions.submit();
    const answer = await nextAnswer();
    answer.says("Yes.");
    answer.end();
    await vi.waitFor(() => expect(state.get().busy).toBe(false));
    for (const screen of screens) {
      expect(screen.said()).toEqual([]);
      expect(screen.state.get().busy).toBe(false);
    }
  });

  it("sends one message at a time, and keeps what the person writes during a turn", async () => {
    const { actions, state } = open();
    actions.say("First");
    actions.write("Second");
    actions.submit();
    expect(state.get().input).toBe("Second");
    await nextAnswer();
    expect(app.answers).toHaveLength(0);
  });

  it("says why a turn failed, and still says it when the screen opens again", async () => {
    const first = open();
    first.actions.say("Hello");
    (await nextAnswer()).fail("the model is off");
    await vi.waitFor(() => expect(first.state.get().busy).toBe(false));
    expect(first.said().at(-1)).toContain("the model is off");
    first.close();
    await vi.waitFor(() => expect(open().said().at(-1)).toContain("the model is off"));
  });

  it("closes the upload card that a file came through, and no other", async () => {
    const { actions, state } = open();
    for (const title of ["First W-2", "Second W-2"])
      await app.model.kernel.db.execute(
        `INSERT INTO requested_actions (id, user_id, filing_id, tax_year, kind, title, detail, conversation, status)
         VALUES (?, ?, ?, 2025, 'upload', ?, '', 'return', 'open')`,
        [title, filing.ownerId, filing.id, title],
      );
    await vi.waitFor(() => expect(state.get().uploadCards).toHaveLength(2));
    const card = state.get().uploadCards.find(({ title }) => title === "First W-2")!;
    actions.upload(card, new File(["%PDF-"], "w2.pdf", { type: "application/pdf" }));
    const statusOf = (title: string) =>
      state.get().uploadCards.find((one) => one.title === title)?.status;
    await vi.waitFor(() => expect(statusOf("First W-2")).toBe("processing"));
    expect(statusOf("Second W-2")).toBe("open");
    actions.skip(card);
    await vi.waitFor(() => expect(statusOf("First W-2")).toBeUndefined());
  });

  it("keeps nothing of a return that is deleted during a turn", async () => {
    const { actions, state } = open();
    actions.say("Hello");
    const answer = await nextAnswer();
    await app.model.deleteReturn(filing);
    answer.end();
    await vi.waitFor(() => expect(state.get().busy).toBe(false));
    expect(state.get().messages).toEqual([]);
  });

  it("sends nothing while no model is connected", () => {
    app.model.connection.set({ cadeModel: null, ready: false, canonReady: false });
    const { actions, state } = open();
    actions.write("Hello");
    actions.submit();
    expect(state.get()).toMatchObject({ busy: false, input: "Hello", modelReady: false });
  });
});
