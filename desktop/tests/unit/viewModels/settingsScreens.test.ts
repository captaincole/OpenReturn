/*
 * The first setup, the settings, the status bar and Quick Jump without a window: a model is
 * connected as soon as its key is there, and a key is kept nowhere in the page.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FormFiller } from "../../../../cade/src/fillForms";
import { loadSettings } from "../../../src/core/desktopSettings";
import { startOf } from "../../../src/core/state/startup";
import type { CorpusStatus, DesktopKernel, ProviderId } from "../../../src/kernel/types";
import { appFrame } from "../../../src/viewModels/appFrame";
import { libraryManager } from "../../../src/viewModels/libraryManager";
import { modelSettings } from "../../../src/viewModels/modelSettings";
import { createNavigation } from "../../../src/viewModels/navigation";
import { quickJump } from "../../../src/viewModels/quickJump";
import { settingsScreen } from "../../../src/viewModels/settingsScreen";
import { setupScreen } from "../../../src/viewModels/setupScreen";
import { statusBar } from "../../../src/viewModels/statusBar";
import type { ViewModel } from "../../../src/viewModels/viewModel";
import { openTestApp, type TestApp } from "../support/appModel";

const searches: Array<{ query: string; end(...texts: string[]): void }> = [];
vi.mock("../../../src/canonHost/librarySearch", () => ({
  searchLibrary: ({ query }: { query: string }) =>
    new Promise((resolve) => {
      const hit = (text: string) => ({ blockId: text, citation: text, text });
      searches.push({ query, end: (...texts) => resolve(texts.map(hit)) });
    }),
}));

const KEY = "sk-a-made-up-key";
const LIBRARIES = {
  corpusExists: true,
  appDbPath: "/data/openreturn.db",
  managed: true,
  libraries: [
    { library: "corpus", exists: true, docCount: 5, blockCount: 9, sizeBytes: 1 },
    { library: "law:CA", exists: true, docCount: 1, blockCount: 9, sizeBytes: 1 },
  ],
} as unknown as CorpusStatus;

let app: TestApp;
let kernel: DesktopKernel;
let keys: Map<ProviderId, { value: string; persist: boolean }>;
const neverFills: FormFiller = async () => [];

beforeEach(async () => {
  app = await openTestApp();
  kernel = app.model.kernel;
  keys = new Map();
  searches.length = 0;
  Object.assign(kernel.keychain, {
    keySource: async (provider: ProviderId) => {
      const entry = keys.get(provider);
      if (!entry) return "none";
      return entry.persist ? "file" : "session";
    },
    setKey: async (provider: ProviderId, key: string, options?: { persist?: boolean }) =>
      void keys.set(provider, { value: key, persist: options?.persist ?? true }),
    deleteKey: async (provider: ProviderId) => void keys.delete(provider),
  });
  Object.assign(kernel.corpus, { status: async () => LIBRARIES });
});

function shown<State, Actions>({ state, actions }: ViewModel<State, Actions>) {
  state.subscribe(() => {});
  return { state, actions };
}

async function started() {
  const nav = createNavigation();
  const start = startOf(app.model, neverFills);
  const frame = shown(appFrame(app.model, nav, start));
  expect(frame.state.get().phase).toBe("opening");
  frame.actions.start();
  await vi.waitFor(() => expect(frame.state.get().phase).not.toBe("opening"));
  return { nav, frame };
}

describe("the start of the app", () => {
  it("asks for a model the first time, and opens when it has one", async () => {
    const { frame } = await started();
    expect(frame.state.get().phase).toBe("setup");
    const setup = shown(setupScreen(app.model));
    setup.actions.finish("  ");
    expect(setup.state.get().problem).toBe("Enter the API key.");
    setup.actions.finish(` ${KEY} `);
    await vi.waitFor(() => expect(frame.state.get().phase).toBe("open"));
    expect(keys.get("google")).toEqual({ value: KEY, persist: true });
    expect(app.model.connection.get()).toMatchObject({ ready: true, canonReady: true });
    const kept = JSON.stringify([setup.state.get(), app.model.appSettings.work.get()]);
    expect(kept).not.toContain(KEY);
    expect(JSON.stringify(await loadSettings(kernel.db))).not.toContain(KEY);
  });

  it("lets the person keep the key for this session only without saving to disk", async () => {
    const { frame } = await started();
    const setup = shown(setupScreen(app.model));
    expect(setup.state.get().storage).toBe("file");
    setup.actions.pickStorage("session");
    expect(setup.state.get().storage).toBe("session");
    setup.actions.finish(KEY);
    await vi.waitFor(() => expect(frame.state.get().phase).toBe("open"));
    expect(keys.get("google")).toEqual({ value: KEY, persist: false });
    expect(app.model.appSettings.keys.get().google).toBe("session");
    expect(app.model.connection.get()).toMatchObject({ ready: true, canonReady: true });
  });

  it("asks nothing when the person started it with a key", async () => {
    Object.assign(kernel.keychain, { keySource: async () => "environment" });
    const { frame } = await started();
    expect(frame.state.get().phase).toBe("open");
    expect((await loadSettings(kernel.db)).setupDone).toBe(true);
  });

  it("opens with no model when the person skips it, and says so", async () => {
    const { frame, nav } = await started();
    shown(setupScreen(app.model)).actions.skip();
    await vi.waitFor(() => expect(frame.state.get().phase).toBe("open"));
    expect(shown(statusBar(app.model, nav)).state.get().modelReady).toBe(false);
  });

  it("stays on the setup and says why when the key cannot be saved", async () => {
    const { frame } = await started();
    Object.assign(kernel.keychain, {
      setKey: async () => Promise.reject(new Error("the keychain is locked")),
    });
    const setup = shown(setupScreen(app.model));
    setup.actions.finish(KEY);
    await vi.waitFor(() => expect(setup.state.get().problem).toBe("the keychain is locked"));
    expect(setup.state.get().saving).toBe(false);
    expect(frame.state.get().phase).toBe("setup");
  });

  it("says why when the database cannot be opened", async () => {
    Object.assign(kernel.db, { query: async () => Promise.reject(new Error("disk is full")) });
    const { frame } = await started();
    expect(frame.state.get()).toMatchObject({ phase: "failed", problem: "disk is full" });
  });
});

describe("the models", () => {
  it("are connected and disconnected as their key comes and goes", async () => {
    await started();
    const { state, actions } = shown(modelSettings(app.model));
    expect(app.model.connection.get().ready).toBe(false);
    actions.saveKey("google", KEY);
    await vi.waitFor(() => expect(app.model.connection.get().ready).toBe(true));
    expect(state.get().keys.google).toBe("file");
    expect(JSON.stringify(state.get())).not.toContain(KEY);
    actions.saveKey("google", KEY, { persist: false });
    await vi.waitFor(() => expect(state.get().keys.google).toBe("session"));
    actions.removeKey("google");
    await vi.waitFor(() => expect(app.model.connection.get()).toMatchObject({ ready: false }));
    expect(app.model.connection.get().canonReady).toBe(false);
  });

  it("save what is typed when the person leaves the field, and keep every other setting", async () => {
    await started();
    const { state, actions } = shown(modelSettings(app.model));
    actions.writeModel("cade", "gemini-4-neon");
    expect(state.get().settings.model).toBe("gemini-4-neon");
    expect(app.model.appSettings.settings.get().model).toBe("gemini-helium");
    shown(settingsScreen(app.model)).actions.pickTheme("dark");
    actions.commit();
    await vi.waitFor(async () =>
      expect(await loadSettings(kernel.db)).toMatchObject({
        model: "gemini-4-neon",
        theme: "dark",
      }),
    );
    actions.pickProvider("canon", "openai");
    expect(state.get().settings).toMatchObject({
      judgeModel: "gpt-4.1-mini",
      model: "gemini-4-neon",
    });
  });

  it("show the answer of the server at the address that was tested", async () => {
    await started();
    let answer = (_body: string) => {};
    Object.assign(kernel.llm, {
      jsonRequest: () =>
        new Promise((resolve) => (answer = (body) => resolve({ status: 200, body }))),
    });
    const { state, actions } = shown(modelSettings(app.model));
    actions.writeAddress("ollama", "http://one/v1");
    actions.test("ollama");
    expect(state.get().serverAnswers["http://one/v1"]).toBe("Asking the server…");
    await new Promise((done) => setTimeout(done, 20));
    actions.writeAddress("ollama", "http://two/v1");
    answer(JSON.stringify({ data: [{ id: "qwen4" }] }));
    await vi.waitFor(() =>
      expect(state.get().serverAnswers["http://one/v1"]).toBe("Connected. 1 models: qwen4"),
    );
    expect(state.get().serverAnswers[state.get().settings.ollamaUrl]).toBeUndefined();
  });
});

describe("the libraries", () => {
  it("say what Canon searches, on both places that show them", async () => {
    const { nav } = await started();
    const bar = shown(statusBar(app.model, nav));
    const manager = shown(libraryManager(app.model));
    expect(bar.state.get().laws).toEqual([{ name: "California law", searched: true }]);
    manager.actions.switchOn("law:CA", false);
    expect(bar.state.get().laws).toEqual([{ name: "California law", searched: false }]);
    expect(manager.state.get().files.map(({ on }) => on)).toEqual([true, false]);
  });

  it("say why a file could not be removed", async () => {
    const { nav } = await started();
    Object.assign(kernel.corpus, {
      removeLibrary: async () => Promise.reject(new Error("the file is in use")),
    });
    const bar = shown(statusBar(app.model, nav));
    shown(libraryManager(app.model)).actions.remove("law:CA");
    await vi.waitFor(() => expect(bar.state.get().problem).toBe("the file is in use"));
    /* A screen that opens later does not show an old notice. */
    expect(shown(settingsScreen(app.model)).state.get().notice).toBeNull();
  });
});

describe("Quick Jump", () => {
  it("keeps the passages of the words before, until the ones for these words are there", async () => {
    const { nav } = await started();
    nav.quickJumpOpen.set(true);
    const { state, actions } = shown(quickJump(app.model, nav));
    actions.write("he");
    expect(searches).toEqual([]);
    actions.write("hea");
    actions.write("heal");
    const [first, second] = searches;
    first.end("late");
    second.end("health");
    await vi.waitFor(() => expect(state.get().hits.map(({ text }) => text)).toEqual(["health"]));
    actions.write("health");
    expect(state.get().hits.map(({ text }) => text)).toEqual(["health"]);
    actions.write("");
    expect(state.get().hits).toEqual([]);
  });

  it("leads to a screen and closes", async () => {
    const { nav } = await started();
    nav.quickJumpOpen.set(true);
    const { state, actions } = shown(quickJump(app.model, nav));
    actions.write("ledger");
    expect(state.get().screens.map(({ id }) => id)).toEqual(["ledger"]);
    actions.openForm("form-540");
    expect(nav.section.get()).toBe("forms");
    expect(nav.selectedForm.get()).toBe("form-540");
    expect(nav.quickJumpOpen.get()).toBe(false);
    actions.openDocuments();
    expect(nav.section.get()).toBe("library");
    expect(nav.libraryTab.get()).toBe("forms");
  });
});
