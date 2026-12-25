import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { setFormFiller } from "../../../cade/src/mastra/fillForms";
import type { TaxFactRow } from "../../../engine/src/facts/rows";
import { connectCade } from "../core/cade";
import { attachToReturn } from "../core/cadeActions";
import { DocumentShelf, readingsToUse, type ShelfProfile } from "../core/documentShelf";
import { inputsChangedAt } from "../core/draftStatus";
import {
  DEFAULT_DESKTOP_SETTINGS,
  FilingStore,
  newReturnTitle,
  type DesktopSettings,
  type FilingRecord,
  type OpenQuestionRecord,
  type RequestedActionRecord,
  type StoredDecisionRow,
  type UserDocumentRecord,
} from "../core/filingStore";
import { lastYearPicture, pictureOfShelf, type TaxPictureData } from "../core/lastYearPicture";
import type { PlanItem } from "../core/memory";
import { cadeModelOf, judgeModelOf, PROVIDERS } from "../core/modelConfig";
import { ProtectedEngineClient, type EngineEvaluationSummary } from "../engine/engineClient";
import { createMemoryKernel } from "../kernel/nodeKernel";
import { createTauriKernel, isTauriRuntime } from "../kernel/tauriKernel";
import type { CorpusStatus, DesktopKernel } from "../kernel/types";
import { AnalyzeView } from "./AnalyzeView";
import { AskView } from "./AskView";
import { ChatWorkspace } from "./ChatWorkspace";
import { CommandPalette } from "./CommandPalette";
import { DocumentsView } from "./DocumentsView";
import { FormsView } from "./FormsView";
import { HomeView } from "./HomeView";
import { IconInspector } from "./Icons";
import { InspectorPane } from "./InspectorPane";
import { KeySetupView } from "./KeySetupView";
import { LedgerView, type LedgerTab } from "./LedgerView";
import { LibraryView } from "./LibraryView";
import { OverviewView } from "./OverviewView";
import { SettingsView } from "./SettingsView";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";
import { useCanon } from "./useCanon";
import { useLawTrail } from "./useLawTrail";

/* Development runs only: a build leaves out the evals and their documents. */
const EvalsView = import.meta.env.DEV
  ? lazy(async () => ({ default: (await import("./EvalsView")).EvalsView }))
  : null;

export type NavSection =
  | "home"
  | "documents"
  | "analyze"
  | "overview"
  | "chat"
  | "deductions"
  | "forms"
  | "ledger"
  | "ask"
  | "library"
  | "evals"
  | "settings";

const SECTION_TITLES: Record<NavSection, string> = {
  home: "Home",
  documents: "Documents",
  analyze: "Analyze a Return",
  overview: "Summary",
  chat: "Cade",
  deductions: "Deductions",
  forms: "Forms & PDFs",
  ledger: "Ledger",
  ask: "Ask the Tax Code",
  library: "Reference Library",
  evals: "Evals",
  settings: "Settings",
};

/** The sections that show one return. The header names the return before the section. */
const RETURN_SECTIONS: NavSection[] = ["overview", "chat", "deductions", "forms", "ledger"];

const SHORTCUT_SECTIONS: Record<string, NavSection> = {
  "1": "home",
  "2": "overview",
  "3": "chat",
  "4": "deductions",
  "5": "forms",
  "6": "ledger",
  "7": "ask",
  "8": "library",
  "9": "documents",
  "0": "analyze",
  ",": "settings",
};

export function App() {
  const kernel: DesktopKernel = useMemo(
    () => (isTauriRuntime() ? createTauriKernel() : createMemoryKernel()),
    [],
  );
  const store = useMemo(() => new FilingStore(kernel), [kernel]);
  const shelf = useMemo(() => new DocumentShelf(kernel), [kernel]);
  const [shelfVersion, setShelfVersion] = useState(0);
  const [shelfCount, setShelfCount] = useState(0);
  const [shelfToUse, setShelfToUse] = useState(0);
  const engineClient = useMemo(() => new ProtectedEngineClient(), []);
  /*
   * The home cards, and the forms that Cade makes, have a worker of their own: the main one
   * keeps the open return for its PDFs.
   */
  const cardEngine = useMemo(() => new ProtectedEngineClient(), []);

  const [section, setSection] = useState<NavSection>("home");
  const law = useLawTrail(setSection);
  const [ledgerTab, setLedgerTab] = useState<LedgerTab>("facts");
  const [askThreadId, setAskThreadId] = useState<string | null>(null);
  const [openEval, setOpenEval] = useState<string | null>(null);
  const [cards, setCards] = useState<Record<string, EngineEvaluationSummary>>({});
  const [pictures, setPictures] = useState<Record<string, TaxPictureData | null>>({});
  /* A filed return on the shelf shows on Home at once, before any return takes it. */
  const [shelfPicture, setShelfPicture] = useState<TaxPictureData | null>(null);
  const [keysVersion, setKeysVersion] = useState(0);
  const [modelReady, setModelReady] = useState(true);
  const [judgeReady, setJudgeReady] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [settings, setSettings] = useState<DesktopSettings>(DEFAULT_DESKTOP_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [startupError, setStartupError] = useState<string | null>(null);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("dark");
  const [corpusStatus, setCorpusStatus] = useState<CorpusStatus | null>(null);

  const [filings, setFilings] = useState<FilingRecord[]>([]);
  const [activeFilingId, setActiveFilingId] = useState<string | null>(null);
  const [facts, setFacts] = useState<TaxFactRow[]>([]);
  const [decisions, setDecisions] = useState<StoredDecisionRow[]>([]);
  const [openQuestions, setOpenQuestions] = useState<OpenQuestionRecord[]>([]);
  const [requestedActions, setRequestedActions] = useState<RequestedActionRecord[]>([]);
  const [documents, setDocuments] = useState<UserDocumentRecord[]>([]);
  const [changedAt, setChangedAt] = useState<string | null>(null);
  const [summary, setSummary] = useState<EngineEvaluationSummary | null>(null);
  const [plan, setPlan] = useState<PlanItem[]>([]);
  const [selectedFormId, setSelectedFormId] = useState<string>("form-1040");
  const [selectedDecisionId, setSelectedDecisionId] = useState<string | null>(null);

  /*
   * Two people use this app: you, and the demo user (a made-up taxpayer). Each sees only
   * their own returns.
   */
  const [demoMode, setDemoMode] = useState(false);
  const profileFilings = useMemo(
    () => filings.filter((filing) => filing.demo === demoMode),
    [filings, demoMode],
  );
  const activeFiling = profileFilings.find((filing) => filing.id === activeFilingId) ?? null;

  /* Apply Light / Dark / System theme and track OS appearance changes live */
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const next: "light" | "dark" =
        settings.theme === "system" ? (mq.matches ? "dark" : "light") : settings.theme;
      setResolvedTheme(next);
      document.documentElement.setAttribute("data-theme", next);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [settings.theme]);

  async function toggleLightDark() {
    const nextTheme: "light" | "dark" = resolvedTheme === "dark" ? "light" : "dark";
    await saveSettings({ ...settings, theme: nextTheme });
  }

  /*
   * A tab of the sidebar, a shortcut or Quick Jump leads to the start of its screen: to the
   * list of the evals, and to the documents and not a law section opened from an answer.
   */
  const { clear: closeLaw } = law;
  const goTo = useCallback(
    (next: NavSection) => {
      setOpenEval(null);
      closeLaw();
      setSection(next);
    },
    [closeLaw],
  );

  /* Global keyboard shortcuts (⌘1-8, ⌘I, ⌘K, ⌘,) */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((previous) => !previous);
      } else if (event.key.toLowerCase() === "i") {
        event.preventDefault();
        setInspectorOpen((previous) => !previous);
      } else if (SHORTCUT_SECTIONS[event.key]) {
        event.preventDefault();
        goTo(SHORTCUT_SECTIONS[event.key]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goTo]);

  /* The return on the screen. A refresh that ends after another return opened shows nothing. */
  const shownFilingId = useRef<string | null>(null);
  const refreshFilingState = useCallback(
    async (filing: FilingRecord | null): Promise<EngineEvaluationSummary | null> => {
      if (!filing) {
        setFacts([]);
        setDecisions([]);
        setOpenQuestions([]);
        setRequestedActions([]);
        setDocuments([]);
        setChangedAt(null);
        setSummary(null);
        return null;
      }

      const [fRows, aRows, dRows, qRows, actRows, docRows, changed] = await Promise.all([
        store.listFacts(filing.id),
        store.listAssumptions(filing.id),
        store.listDecisions(filing.id),
        store.listOpenQuestions(filing.id),
        store.listRequestedActions(filing.id),
        store.listDocuments(filing.id),
        inputsChangedAt(filing.id),
      ]);
      if (shownFilingId.current !== filing.id) return null;
      setFacts(fRows);
      setDecisions(dRows);
      setOpenQuestions(qRows);
      setRequestedActions(actRows);
      setDocuments(docRows);
      setChangedAt(changed);

      const evaluated = await engineClient.evaluate({
        filing: { id: filing.id, taxYear: filing.taxYear },
        facts: fRows,
        assumptions: aRows,
        decisions: dRows,
      });
      if (shownFilingId.current !== filing.id) return null;
      setSummary(evaluated);
      return evaluated;
    },
    [store, engineClient],
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        await connectCade(kernel);
        setFormFiller(cardEngine.fillForCade);
      } catch (err) {
        if (active) setStartupError(err instanceof Error ? err.message : String(err));
        return;
      }
      await store.deleteEvalReturns();
      const [loadedSettings, status, existingFilings] = await Promise.all([
        store.loadSettings().catch(() => DEFAULT_DESKTOP_SETTINGS),
        kernel.corpus.status().catch(() => null),
        store.listFilings(),
      ]);
      if (!active) return;
      /*
       * A key in the environment is the setup: the person who started the app gave it
       * on purpose, so the setup screen has nothing to ask.
       */
      const keyIsGiven =
        !loadedSettings.setupDone &&
        (await kernel.keychain.keySource?.(loadedSettings.provider).catch(() => "none")) ===
          "environment";
      const startSettings = keyIsGiven ? { ...loadedSettings, setupDone: true } : loadedSettings;
      if (keyIsGiven) await store.saveSettings(startSettings).catch(() => undefined);
      if (!active) return;
      setSettings(startSettings);
      setSettingsLoaded(true);
      setCorpusStatus(status);

      setFilings(existingFilings);
      setActiveFilingId(existingFilings.find((filing) => !filing.demo)?.id ?? null);
    })();
    return () => {
      active = false;
      engineClient.terminate();
      cardEngine.terminate();
    };
  }, [kernel, store, engineClient, cardEngine]);

  /* A model is connected when its provider has what it needs: a key, or an address. */
  useEffect(() => {
    let active = true;
    const ready = (provider: DesktopSettings["provider"]) => {
      const needsKey = PROVIDERS.find((known) => known.id === provider)?.needsKey ?? false;
      if (needsKey) return kernel.keychain.hasKey(provider).catch(() => false);
      return Promise.resolve(provider === "custom" ? settings.customUrl.trim() !== "" : true);
    };
    void Promise.all([ready(settings.provider), ready(settings.judgeProvider)]).then(
      ([cadeIsReady, judgeIsReady]) => {
        if (!active) return;
        setModelReady(cadeIsReady);
        setJudgeReady(judgeIsReady);
      },
    );
    return () => {
      active = false;
    };
  }, [kernel, settings.provider, settings.judgeProvider, settings.customUrl, keysVersion]);

  /* Home shows each return's numbers: evaluate them when Home opens. */
  useEffect(() => {
    if (section !== "home") return;
    let active = true;
    void (async () => {
      for (const filing of filings) {
        const [fRows, aRows, dRows] = await Promise.all([
          store.listFacts(filing.id),
          store.listAssumptions(filing.id),
          store.listDecisions(filing.id),
        ]);
        const card = await cardEngine
          .evaluate({
            filing: { id: filing.id, taxYear: filing.taxYear },
            facts: fRows,
            assumptions: aRows,
            decisions: dRows,
          })
          .catch(() => null);
        if (!active) return;
        if (card) setCards((prev) => ({ ...prev, [filing.id]: card }));
        const picture = lastYearPicture(fRows);
        setPictures((prev) => ({ ...prev, [filing.id]: picture }));
      }
    })();
    return () => {
      active = false;
    };
  }, [section, filings, store, cardEngine, shelfVersion]);

  async function refreshCorpusStatus() {
    setCorpusStatus(await kernel.corpus.status().catch(() => null));
  }

  async function saveSettings(next: DesktopSettings) {
    setSettings(next);
    await store.saveSettings(next);
  }

  useEffect(() => {
    shownFilingId.current = activeFiling?.id ?? null;
    void refreshFilingState(activeFiling);
  }, [activeFiling, refreshFilingState]);

  const cadeModel = useMemo(() => cadeModelOf(settings), [settings]);

  /* The shelf of the user in view, and what the open return has not taken from it. */
  const shelfProfile: ShelfProfile = demoMode ? "demo" : "you";
  useEffect(() => {
    let active = true;
    void (async () => {
      const [docs, readings] = await Promise.all([
        shelf.listDocuments(shelfProfile),
        shelf.listReadings(shelfProfile),
      ]);
      const uses = activeFiling ? await shelf.listUses(activeFiling.id) : [];
      if (!active) return;
      setShelfCount(docs.length);
      setShelfPicture(pictureOfShelf(readings));
      setShelfToUse(activeFiling ? readingsToUse(readings, uses, activeFiling.taxYear).length : 0);
    })().catch(() => undefined);
    return () => {
      active = false;
    };
  }, [shelf, shelfProfile, activeFiling, shelfVersion]);
  const judgeModel = useMemo(() => judgeModelOf(settings), [settings]);
  const refreshActive = useCallback(
    () => refreshFilingState(activeFiling),
    [refreshFilingState, activeFiling],
  );
  const canonModel = settingsLoaded && judgeReady && corpusStatus?.corpusExists ? judgeModel : null;
  useCanon({
    kernel,
    judgeModel: canonModel,
    settings,
    filing: activeFiling,
    decisions,
    refresh: refreshActive,
  });

  const firstNameFact = facts.find(
    (fact) => fact.key === "identity.name.first" || fact.key === "name.first",
  );
  const firstName = typeof firstNameFact?.value === "string" ? firstNameFact.value : null;

  async function handleCreateBlank() {
    const own = filings.filter((filing) => !filing.demo);
    const created = await store.createFiling(2025, newReturnTitle(2025, own));
    setFilings((prev) => [created, ...prev]);
    setDemoMode(false);
    setActiveFilingId(created.id);
    setSection("chat");
  }

  async function handleRenameFiling(filing: FilingRecord, title: string) {
    await store.renameFiling(filing.id, title);
    setFilings((prev) => prev.map((one) => (one.id === filing.id ? { ...one, title } : one)));
  }

  /* When the open return goes, the next one opens and Home shows what is left. */
  async function handleDeleteFiling(filing: FilingRecord) {
    await store.deleteFiling(filing.id);
    await shelf.forgetReturn(filing.id);
    setFilings((prev) => prev.filter((one) => one.id !== filing.id));
    if (filing.id !== activeFiling?.id) return;
    setActiveFilingId(profileFilings.find((one) => one.id !== filing.id)?.id ?? null);
    if (RETURN_SECTIONS.includes(section)) setSection("home");
  }

  /* Switches between you and the demo user. The demo user's return is made on first use. */
  async function handleSwitchUser(toDemo: boolean) {
    let first = filings.find((filing) => filing.demo === toDemo) ?? null;
    if (toDemo && !first) {
      first = await store.seedAlexDemoFiling();
      const seeded = first;
      setFilings((prev) => [seeded, ...prev]);
    }
    setDemoMode(toDemo);
    setActiveFilingId(first?.id ?? null);
    setSection("home");
  }

  async function handleAttachRequiredDoc(attachmentKey: string, file: File) {
    if (!activeFiling) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    await attachToReturn(store, activeFiling, attachmentKey, {
      name: file.name,
      type: file.type,
      bytes,
    });
    await refreshFilingState(activeFiling);
  }

  const showInspector =
    inspectorOpen &&
    (section === "chat" || section === "deductions" || section === "forms" || section === "ledger");

  if (startupError) {
    return (
      <div className="flex h-screen items-center justify-center p-8 text-[14px]">
        Could not open the local database: {startupError}
      </div>
    );
  }
  if (settingsLoaded && !settings.setupDone) {
    return (
      <KeySetupView
        kernel={kernel}
        settings={settings}
        onDone={async (next) => {
          await saveSettings(next);
          setKeysVersion((previous) => previous + 1);
        }}
      />
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden">
      {/* Main 3-Pane Desktop Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          section={section}
          filings={profileFilings}
          activeFiling={activeFiling}
          demoMode={demoMode}
          userName={demoMode ? "Alex Morales" : (firstName ?? "You")}
          onSwitchUser={(toDemo) => void handleSwitchUser(toDemo)}
          resolvedTheme={resolvedTheme}
          onNavigate={goTo}
          onSelectFiling={(id) => {
            setActiveFilingId(id);
            if (!RETURN_SECTIONS.includes(section)) setSection("overview");
          }}
          onCreateBlank={() => void handleCreateBlank()}
          onRenameFiling={handleRenameFiling}
          onDeleteFiling={handleDeleteFiling}
          onToggleTheme={() => void toggleLightDark()}
        />

        {/* Center Window Toolbar + Primary Content + Collapsible Inspector */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header
            data-tauri-drag-region
            className="desktop-chrome flex h-13 shrink-0 items-center justify-between border-b px-5"
            style={{ background: "var(--bg-toolbar)" }}
          >
            <div className="flex items-center gap-2.5">
              {activeFiling && RETURN_SECTIONS.includes(section) && (
                <>
                  <button
                    onClick={() => setSection("overview")}
                    className="text-[16px] font-semibold hover:underline"
                  >
                    {activeFiling.title}
                  </button>
                  <span className="text-[15px]" style={{ color: "var(--text-tertiary)" }}>
                    ›
                  </span>
                </>
              )}
              <h1
                className="text-[16px] font-semibold"
                style={{
                  color: RETURN_SECTIONS.includes(section) ? "var(--text-secondary)" : undefined,
                }}
              >
                {SECTION_TITLES[section]}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPaletteOpen(true)}
                className="desktop-btn h-8.5 gap-3 px-3 text-[13px]"
                style={{ color: "var(--text-secondary)" }}
              >
                <span>Quick Jump &amp; Search</span>
                <kbd className="font-mono text-[11.5px]" style={{ color: "var(--text-tertiary)" }}>
                  ⌘K
                </kbd>
              </button>

              <button
                onClick={() => setInspectorOpen((previous) => !previous)}
                className="desktop-btn h-8.5 px-2.5"
                title="Toggle Right Inspector (⌘I)"
                style={{
                  background: showInspector ? "var(--bg-active)" : undefined,
                  color: showInspector ? "var(--accent-fg)" : undefined,
                }}
              >
                <IconInspector className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Center + Right Inspector */}
          <div className="flex min-h-0 flex-1 overflow-hidden">
            <main className="min-w-0 flex-1 overflow-hidden">
              {section === "home" && (
                <HomeView
                  firstName={demoMode ? "Alex" : firstName}
                  demoMode={demoMode}
                  filings={profileFilings}
                  cards={cards}
                  lastYearPicture={
                    shelfPicture ??
                    filings
                      .map((filing) => pictures[filing.id])
                      .find((picture) => picture != null) ??
                    null
                  }
                  documentCount={shelfCount}
                  modelReady={modelReady}
                  onOpenFiling={(id, next) => {
                    setActiveFilingId(id);
                    setSection(next);
                  }}
                  onNavigate={setSection}
                  onCreateBlank={() => void handleCreateBlank()}
                  onSwitchUser={(toDemo) => void handleSwitchUser(toDemo)}
                />
              )}
              {section === "overview" && (
                <OverviewView
                  filing={activeFiling}
                  summary={summary}
                  openQuestions={openQuestions}
                  documentsToUse={shelfToUse}
                  onAttachRequiredDoc={(key, file) => void handleAttachRequiredDoc(key, file)}
                  onNavigate={setSection}
                  onSelectForm={setSelectedFormId}
                />
              )}
              {section === "chat" && activeFiling && (
                <ChatWorkspace
                  key={activeFiling.id}
                  kernel={kernel}
                  store={store}
                  filing={activeFiling}
                  conversation="return"
                  summary={summary}
                  requestedActions={requestedActions}
                  cadeModel={cadeModel}
                  judgeModel={judgeModel}
                  modelReady={modelReady}
                  onOpenSettings={() => setSection("settings")}
                  onOpenReturn={() => setSection("chat")}
                  onPlanChanged={setPlan}
                  onStateMutated={() => refreshFilingState(activeFiling)}
                />
              )}
              {section === "deductions" && activeFiling && (
                <ChatWorkspace
                  key={activeFiling.id}
                  kernel={kernel}
                  store={store}
                  filing={activeFiling}
                  conversation="deductions"
                  summary={summary}
                  requestedActions={requestedActions}
                  cadeModel={cadeModel}
                  judgeModel={judgeModel}
                  modelReady={modelReady}
                  onOpenSettings={() => setSection("settings")}
                  onOpenReturn={() => setSection("chat")}
                  onPlanChanged={setPlan}
                  onStateMutated={() => refreshFilingState(activeFiling)}
                />
              )}
              {section === "forms" && (
                <FormsView
                  kernel={kernel}
                  store={store}
                  filing={activeFiling}
                  engineClient={engineClient}
                  summary={summary}
                  inputsChangedAt={changedAt}
                  selectedFormId={selectedFormId}
                  onSelectForm={setSelectedFormId}
                  onSavedDraft={() => void refreshFilingState(activeFiling)}
                />
              )}
              {section === "ledger" && (
                <LedgerView
                  tab={ledgerTab}
                  onTab={setLedgerTab}
                  kernel={kernel}
                  store={store}
                  filing={activeFiling}
                  summary={summary}
                  facts={facts}
                  decisions={decisions}
                  openQuestions={openQuestions}
                  requestedActions={requestedActions}
                  documents={documents}
                  inputsChangedAt={changedAt}
                  onOpenDocuments={() => setSection("documents")}
                  onAttachRequiredDoc={(key, file) => void handleAttachRequiredDoc(key, file)}
                  selectedDecisionId={selectedDecisionId}
                  onSelectDecision={setSelectedDecisionId}
                  onMutated={async () => {
                    await refreshFilingState(activeFiling);
                  }}
                />
              )}
              {section === "documents" && (
                <DocumentsView
                  kernel={kernel}
                  shelf={shelf}
                  store={store}
                  profile={shelfProfile}
                  filings={profileFilings}
                  model={cadeModel}
                  modelReady={modelReady}
                  onOpenSettings={() => setSection("settings")}
                  onChanged={(filingId) => {
                    setShelfVersion((previous) => previous + 1);
                    /* No return named: a document was removed or read again, and its facts left every return. */
                    if (activeFiling && (!filingId || filingId === activeFiling.id))
                      void refreshFilingState(activeFiling);
                  }}
                />
              )}
              {section === "analyze" && (
                <AnalyzeView
                  kernel={kernel}
                  shelf={shelf}
                  model={cadeModel}
                  modelReady={modelReady}
                  ownProfile={shelfProfile}
                  onOpenSettings={() => setSection("settings")}
                  onMovedToOwn={() => setShelfVersion((previous) => previous + 1)}
                />
              )}
              {section === "ask" && (
                <AskView
                  store={store}
                  canonReady={canonModel !== null}
                  threadId={askThreadId}
                  onThread={setAskThreadId}
                  onOpenLaw={(blockId) => law.openFrom("ask", blockId)}
                />
              )}
              {section === "library" && (
                <LibraryView kernel={kernel} corpusStatus={corpusStatus} law={law} />
              )}
              {section === "evals" && EvalsView && (
                <Suspense fallback={null}>
                  <EvalsView
                    kernel={kernel}
                    model={cadeModel}
                    modelReady={modelReady}
                    openEval={openEval}
                    onOpenEval={setOpenEval}
                    onOpenSettings={() => setSection("settings")}
                  />
                </Suspense>
              )}
              {section === "settings" && (
                <SettingsView
                  kernel={kernel}
                  corpusStatus={corpusStatus}
                  settings={settings}
                  onSaveSettings={saveSettings}
                  onLibrariesChanged={refreshCorpusStatus}
                  onKeysChanged={() => setKeysVersion((previous) => previous + 1)}
                />
              )}
            </main>

            {showInspector && (
              <InspectorPane
                section={section}
                store={store}
                filing={activeFiling}
                summary={summary}
                plan={plan}
                openQuestions={openQuestions}
                decisions={decisions}
                selectedDecisionId={selectedDecisionId}
                selectedFormId={selectedFormId}
                canonReady={canonModel !== null}
                onOpenLaw={(blockId) => law.openFrom("ledger", blockId)}
                onMutated={async () => {
                  await refreshFilingState(activeFiling);
                }}
              />
            )}
          </div>
        </div>
      </div>

      <StatusBar
        kernel={kernel}
        summary={summary}
        corpusStatus={corpusStatus}
        settings={settings}
        modelReady={modelReady}
        onSaveSettings={saveSettings}
        onLibrariesChanged={refreshCorpusStatus}
        onOpenSettings={() => setSection("settings")}
        onKeysChanged={() => setKeysVersion((previous) => previous + 1)}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        summary={summary}
        onNavigate={goTo}
        onSelectForm={setSelectedFormId}
      />
    </div>
  );
}
