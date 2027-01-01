/*
 * The sidebar, Home, the Summary, the Ledger and the panel on the right, without a window: one
 * list of returns, and each screen follows what is written, with nobody telling it.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setCanonTools } from "../../../../cade/src/canon/client";
import type { FilingRecord } from "../../../src/core/filingStore";
import { factValueOf } from "../../../src/viewModels/factValue";
import { homeScreen } from "../../../src/viewModels/homeScreen";
import { inspector } from "../../../src/viewModels/inspector";
import { ledgerScreen } from "../../../src/viewModels/ledgerScreen";
import { createNavigation, type Navigation } from "../../../src/viewModels/navigation";
import { sidebar } from "../../../src/viewModels/sidebar";
import { summaryScreen } from "../../../src/viewModels/summaryScreen";
import type { ViewModel } from "../../../src/viewModels/viewModel";
import { openTestApp, type TestApp } from "../support/appModel";

let app: TestApp;
let nav: Navigation;

beforeEach(async () => {
  app = await openTestApp();
  nav = createNavigation();
  await app.model.returnList.load();
});

/* A screen that is drawn, so its state is kept current. */
function shown<State, Actions>({ state, actions }: ViewModel<State, Actions>) {
  const close = state.subscribe(() => {});
  return { state, actions, close };
}

const openSidebar = () => shown(sidebar(app.model, nav));
const titles = (side: ReturnType<typeof openSidebar>) =>
  side.state.get().returns.map((filing) => filing.title);

async function newReturns(count: number): Promise<FilingRecord[]> {
  const side = openSidebar();
  for (let at = 1; at <= count; at += 1) {
    side.actions.createReturn();
    await vi.waitFor(() => expect(side.state.get().returns).toHaveLength(at));
  }
  return side.state.get().returns;
}

const decide = (filing: FilingRecord, decisionKey: string) =>
  app.model.store.recordDecision(filing.id, 2025, {
    decisionKey,
    decision: "yes",
    rationale: "Test",
    supportingFactKeys: [],
    confidence: "high",
    sourceNote: "test",
  });

describe("the list of returns", () => {
  it("opens a new return in Cade's conversation, and gives each its own name", async () => {
    await newReturns(2);
    const side = openSidebar();
    expect(titles(side)).toEqual(["2025 Return (2)", "2025 Return"]);
    expect(side.state.get()).toMatchObject({
      section: "chat",
      openId: side.state.get().returns[0].id,
    });
  });

  it("gives each new return its own name, also when asked for twice at once", async () => {
    const side = openSidebar();
    side.actions.createReturn();
    side.actions.createReturn();
    await vi.waitFor(() => expect(side.state.get().returns).toHaveLength(2));
    expect(titles(side)).toEqual(["2025 Return (2)", "2025 Return"]);
    expect(side.state.get().openId).toBe(side.state.get().returns[0].id);
  });

  it("shows a new name on every screen", async () => {
    const [filing] = await newReturns(1);
    const side = openSidebar();
    const home = shown(homeScreen(app.model, nav));
    await side.actions.renameReturn(filing, "Mine");
    await vi.waitFor(() => expect(titles(side)).toEqual(["Mine"]));
    expect(home.state.get().returns[0].filing.title).toBe("Mine");
  });

  it("opens the next return and Home when the open one is deleted", async () => {
    const [newest, first] = await newReturns(2);
    const side = openSidebar();
    await side.actions.deleteReturn(newest);
    expect(side.state.get()).toMatchObject({ section: "home", openId: first.id });
    expect(titles(side)).toEqual(["2025 Return"]);
  });

  it("stays where the person is when another return is deleted", async () => {
    const [newest, first] = await newReturns(2);
    const side = openSidebar();
    side.actions.openReturn(newest.id, "ledger");
    await side.actions.deleteReturn(first);
    expect(side.state.get()).toMatchObject({ section: "ledger", openId: newest.id });
  });

  it("makes one sample return, also when the person asks for it twice", async () => {
    const side = openSidebar();
    side.actions.switchUser(true);
    side.actions.switchUser(true);
    await vi.waitFor(() => expect(side.state.get().openId).not.toBeNull());
    expect(titles(side)).toEqual(["Alex Morales 2025 Return"]);
    side.actions.switchUser(false);
    expect(side.state.get()).toMatchObject({ returns: [], openId: null, userName: "You" });
    const all = await app.model.store.listFilings();
    expect(all).toHaveLength(1);
  });

  it("shows the sample return only when it has all its answers", async () => {
    const side = openSidebar();
    const answers: Promise<number>[] = [];
    side.state.subscribe(() => {
      const [sample] = side.state.get().returns;
      if (sample) answers.push(app.model.store.listDecisions(sample.id).then((all) => all.length));
    });
    side.actions.switchUser(true);
    await vi.waitFor(() => expect(side.state.get().openId).not.toBeNull());
    const { id } = side.state.get().returns[0];
    const complete = (await app.model.store.listDecisions(id)).length;
    expect(complete).toBeGreaterThan(5);
    expect(new Set(await Promise.all(answers))).toEqual(new Set([complete]));
  });

  it("does not open the sample return for a person who went back to their own", async () => {
    const [own] = await newReturns(1);
    const side = openSidebar();
    side.actions.switchUser(true);
    side.actions.switchUser(false);
    await vi.waitFor(() => expect(app.model.returnList.all.get()).toHaveLength(2));
    expect(side.state.get()).toMatchObject({ demoMode: false, openId: own.id });
  });
});

describe("Home", () => {
  it("computes every return in view, and only those", async () => {
    const side = openSidebar();
    side.actions.switchUser(true);
    const home = shown(homeScreen(app.model, nav));
    await vi.waitFor(() =>
      expect(home.state.get().returns[0]?.summary?.money.federalRefund).toBe(585),
    );
    expect(home.state.get().firstName).toBe("Alex");
    home.actions.switchUser(false);
    expect(home.state.get().returns).toEqual([]);
  });
});

describe("the Ledger", () => {
  it("takes a fact that the person types, and the Summary and the tabs follow", async () => {
    const [filing] = await newReturns(1);
    const ledger = shown(ledgerScreen(app.model, nav, filing));
    const summary = shown(summaryScreen(app.model, nav, filing));
    await vi.waitFor(() => expect(summary.state.get().stillNeeded).toBeGreaterThan(0));
    ledger.actions.toggleNewFact();
    ledger.actions.writeNewFact({ key: "identity.occupation", value: "Potter" });
    ledger.actions.saveNewFact();
    expect(ledger.state.get().newFact).not.toBeNull();
    ledger.actions.writeNewFact({ source: "verbal" });
    ledger.actions.saveNewFact();
    expect(ledger.state.get().newFact).toBeNull();
    await vi.waitFor(() => expect(ledger.state.get().facts).toHaveLength(1));
    expect(ledger.state.get().tabs[0]).toEqual(["facts", "Tax Facts (1)"]);

    ledger.actions.filterBy("  POTTERY ");
    expect(ledger.state.get().facts).toEqual([]);
    ledger.actions.filterBy("Occupation");
    ledger.actions.deleteFact(ledger.state.get().facts[0].id);
    await vi.waitFor(() => expect(ledger.state.get().facts).toEqual([]));
  });

  it("shows each step of Cade as he takes it", async () => {
    const [filing] = await newReturns(1);
    const ledger = shown(ledgerScreen(app.model, nav, filing));
    await vi.waitFor(() =>
      expect(ledger.state.get().activity).toEqual({ turns: [], hasTurns: false }),
    );
    void app.model.conversations.send(filing, "return", {
      text: "What is missing?",
      model: app.model.connection.get().cadeModel!,
    });
    await vi.waitFor(() => expect(ledger.state.get().activity?.turns).toHaveLength(1));
    await vi.waitFor(() => expect(app.answers).toHaveLength(1));
    app.answers[0].says("Your W-2.");
    app.answers[0].end();
    await vi.waitFor(() => expect(ledger.state.get().activity?.turns[0].steps).toHaveLength(1));
    ledger.actions.filterBy("nothing like it");
    expect(ledger.state.get().activity).toEqual({ turns: [], hasTurns: true });
  });
});

describe("the panel on the right", () => {
  it("shows a review under its own decision, whatever is selected when it ends", async () => {
    const [filing] = await newReturns(1);
    await decide(filing, "decisions.first");
    await decide(filing, "decisions.second");
    const reviews: Array<() => void> = [];
    setCanonTools({
      run_ground: () =>
        new Promise((_resolve, reject) => {
          reviews.push(() => reject(new Error("no judge")));
        }),
    });
    nav.show("ledger");
    const panel = shown(inspector(app.model, nav));
    const ledger = shown(ledgerScreen(app.model, nav, filing));
    await vi.waitFor(() => expect(ledger.state.get().decisions).toHaveLength(2));
    const [one, other] = ledger.state.get().decisions;
    ledger.actions.selectDecision(one.id);
    panel.actions.review();
    expect(panel.state.get()).toMatchObject({
      kind: "decision",
      reviewing: true,
      canReview: false,
    });
    ledger.actions.selectDecision(other.id);
    expect(panel.state.get()).toMatchObject({ reviewing: false, canReview: true });
    await vi.waitFor(() => expect(reviews).toHaveLength(1));
    reviews[0]();
    ledger.actions.selectDecision(one.id);
    await vi.waitFor(() => expect(panel.state.get()).toMatchObject({ reviewing: false }));
    const { decision } = panel.state.get() as { decision: { id: string; verdict: string | null } };
    expect(decision.id).toBe(one.id);
    await vi.waitFor(() =>
      expect(ledger.state.get().decisions.find(({ id }) => id === other.id)?.verdict).toBeNull(),
    );
  });

  it("follows the screen: the open form, or what the return still needs", async () => {
    const side = openSidebar();
    side.actions.switchUser(true);
    const panel = shown(inspector(app.model, nav));
    nav.show("forms");
    await vi.waitFor(() =>
      expect(panel.state.get()).toMatchObject({ kind: "form", form: { formId: "form-1040" } }),
    );
    nav.show("chat");
    expect(panel.state.get()).toMatchObject({ kind: "return", plan: [] });
  });
});

describe("the way through the law", () => {
  it("goes back page by page, and then to the screen it began on", () => {
    nav.openLaw("ledger", "469(g)(1)");
    expect(nav.section.get()).toBe("library");
    expect(nav.law.get().backLabel).toBe("Back to the decision");
    nav.goToLaw({ kind: "section", citation: "163(h)" });
    expect(nav.law.get().backLabel).toBe("Back");
    nav.backFromLaw();
    expect(nav.law.get().place).toEqual({ kind: "section", citation: "469(g)(1)" });
    nav.backFromLaw();
    expect(nav.law.get().place).toBeNull();
    expect(nav.section.get()).toBe("ledger");
  });
});

describe("a value that a person types", () => {
  it.each([
    ["true", true],
    [" 12 ", 12],
    ["-12.50", -12.5],
    ["12.", "12."],
    ["1e3", "1e3"],
    ["1.2.3", "1.2.3"],
    ["94110-1234", "94110-1234"],
    ["", ""],
  ])("%j", (typed, value) => {
    expect(factValueOf(typed)).toBe(value);
  });
});
