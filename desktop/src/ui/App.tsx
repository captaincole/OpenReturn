import { useCallback, useEffect, useMemo, useState } from "react";
import type { TaxFactRow } from "../../../engine/src/facts/rows";
import {
  DEFAULT_DESKTOP_SETTINGS,
  FilingStore,
  type DesktopSettings,
  type FilingRecord,
  type OpenQuestionRecord,
  type PriorYearRunRecord,
  type RequestedActionRecord,
  type StoredDecisionRow,
  type UserDocumentRecord,
} from "../core/filingStore";
import type { ModelConfig } from "../core/llm";
import type { PlanItem } from "../core/memory";
import { ingestPriorYearReturnPdf } from "../core/priorYearIngest";
import { ProtectedEngineClient, type EngineEvaluationSummary } from "../engine/engineClient";
import { connectCade } from "../core/cade";
import { createMemoryKernel } from "../kernel/nodeKernel";
import { createTauriKernel, isTauriRuntime } from "../kernel/tauriKernel";
import { KeySetupView } from "./KeySetupView";
import type { CorpusStatus, DesktopKernel } from "../kernel/types";
import { AskView } from "./AskView";
import { ChatWorkspace } from "./ChatWorkspace";
import { CommandPalette } from "./CommandPalette";
import { FormsView } from "./FormsView";
import {
  IconAsk,
  IconChat,
  IconForms,
  IconInspector,
  IconLedger,
  IconLibrary,
  IconMoon,
  IconOverview,
  IconScale,
  IconSettings,
  IconSun,
} from "./Icons";
import { InspectorPane } from "./InspectorPane";
import { LedgerView } from "./LedgerView";
import { LibraryView } from "./LibraryView";
import { OverviewView } from "./OverviewView";
import { SettingsView } from "./SettingsView";

export type NavSection =
  | "overview"
  | "chat"
  | "deductions"
  | "forms"
  | "ledger"
  | "ask"
  | "library"
  | "settings";

const SECTION_TITLES: Record<NavSection, string> = {
  overview: "Overview",
  chat: "Cade CPA",
  deductions: "Deductions",
  forms: "Forms & PDFs",
  ledger: "Filing Ledger",
  ask: "Ask The Tax Code",
  library: "Reference Library & Law",
  settings: "Settings",
};

export function App() {
  const kernel: DesktopKernel = useMemo(
    () => (isTauriRuntime() ? createTauriKernel() : createMemoryKernel()),
    [],
  );
  const store = useMemo(() => new FilingStore(kernel), [kernel]);
  const engineClient = useMemo(() => new ProtectedEngineClient(), []);

  const [section, setSection] = useState<NavSection>("overview");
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
  const [priorYearRuns, setPriorYearRuns] = useState<PriorYearRunRecord[]>([]);
  const [priorYearBusyStage, setPriorYearBusyStage] = useState<string | null>(null);
  const [summary, setSummary] = useState<EngineEvaluationSummary | null>(null);
  const [plan, setPlan] = useState<PlanItem[]>([]);
  const [selectedFormId, setSelectedFormId] = useState<string>("form-1040");
  const [selectedDecisionId, setSelectedDecisionId] = useState<string | null>(null);

  const activeFiling = filings.find((f) => f.id === activeFilingId) ?? null;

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
    const next = { ...settings, theme: nextTheme };
    setSettings(next);
    await store.saveSettings(next);
  }

  /* Global native desktop keyboard shortcuts (⌘1-7, ⌘I, ⌘K, ⌘,) */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key.toLowerCase() === "i") {
        e.preventDefault();
        setInspectorOpen((v) => !v);
      } else if (e.key === ",") {
        e.preventDefault();
        setSection("settings");
      } else if (e.key === "1") {
        e.preventDefault();
        setSection("overview");
      } else if (e.key === "2") {
        e.preventDefault();
        setSection("chat");
      } else if (e.key === "3") {
        e.preventDefault();
        setSection("deductions");
      } else if (e.key === "4") {
        e.preventDefault();
        setSection("forms");
      } else if (e.key === "5") {
        e.preventDefault();
        setSection("ledger");
      } else if (e.key === "6") {
        e.preventDefault();
        setSection("ask");
      } else if (e.key === "7") {
        e.preventDefault();
        setSection("library");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const refreshFilingState = useCallback(
    async (filing: FilingRecord | null): Promise<EngineEvaluationSummary | null> => {
      if (!filing) {
        setFacts([]);
        setDecisions([]);
        setOpenQuestions([]);
        setRequestedActions([]);
        setDocuments([]);
        setPriorYearRuns([]);
        setSummary(null);
        return null;
      }

      const [fRows, aRows, dRows, qRows, actRows, docRows, pyRuns] = await Promise.all([
        store.listFacts(filing.id),
        store.listAssumptions(filing.id),
        store.listDecisions(filing.id),
        store.listOpenQuestions(filing.id),
        store.listRequestedActions(filing.id),
        store.listDocuments(filing.id),
        store.listPriorYearRuns(filing.id),
      ]);
      setFacts(fRows);
      setDecisions(dRows);
      setOpenQuestions(qRows);
      setRequestedActions(actRows);
      setDocuments(docRows);
      setPriorYearRuns(pyRuns);

      const evaluated = await engineClient.evaluate({
        filing: { id: filing.id, taxYear: filing.taxYear },
        facts: fRows,
        assumptions: aRows,
        decisions: dRows,
      });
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
      } catch (err) {
        if (active) setStartupError(err instanceof Error ? err.message : String(err));
        return;
      }
      const [loadedSettings, status, existingFilings] = await Promise.all([
        store.loadSettings().catch(() => DEFAULT_DESKTOP_SETTINGS),
        kernel.corpus.status().catch(() => null),
        store.listFilings(),
      ]);
      if (!active) return;
      setSettings(loadedSettings);
      setSettingsLoaded(true);
      setCorpusStatus(status);

      let list = existingFilings;
      if (list.length === 0) {
        const seeded = await store.seedAlexDemoFiling();
        list = [seeded];
      }
      if (!active) return;
      setFilings(list);
      setActiveFilingId(list[0].id);
    })();
    return () => {
      active = false;
      engineClient.terminate();
    };
  }, [kernel, store, engineClient]);

  useEffect(() => {
    void refreshFilingState(activeFiling);
  }, [activeFiling, refreshFilingState]);

  const cadeModel: ModelConfig = useMemo(
    () => ({
      provider: settings.provider,
      model: settings.model,
      baseUrl: settings.provider === "ollama" ? settings.ollamaUrl : undefined,
    }),
    [settings],
  );

  const judgeModel: ModelConfig = useMemo(
    () => ({
      provider: settings.judgeProvider,
      model: settings.judgeModel,
      baseUrl: settings.judgeProvider === "ollama" ? settings.ollamaUrl : undefined,
    }),
    [settings],
  );

  async function handleCreateBlank() {
    const created = await store.createFiling(2025, `2025 Return (${filings.length + 1})`);
    setFilings((prev) => [created, ...prev]);
    setActiveFilingId(created.id);
    setSection("chat");
  }

  async function handleCreateSample() {
    const seeded = await store.seedAlexDemoFiling();
    setFilings((prev) => [seeded, ...prev]);
    setActiveFilingId(seeded.id);
    setSection("overview");
  }

  async function handleUploadPriorYearPdf(file: File) {
    if (!activeFiling || priorYearBusyStage) return;
    setPriorYearBusyStage(`Reading ${file.name}…`);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      await ingestPriorYearReturnPdf({
        kernel,
        store,
        model: cadeModel,
        filingId: activeFiling.id,
        filingTaxYear: activeFiling.taxYear,
        filename: file.name,
        pdfBytes: bytes,
        onStage: (stage) => setPriorYearBusyStage(stage),
      });
    } catch {
      /* Failure is recorded in prior_year_ingest_runs and surfaced in UI */
    } finally {
      setPriorYearBusyStage(null);
      await refreshFilingState(activeFiling);
    }
  }

  async function handleAttachRequiredDoc(attachmentKey: string, file: File) {
    if (!activeFiling) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    await store.attachDocumentToRequirement({
      filingId: activeFiling.id,
      taxYear: activeFiling.taxYear,
      attachmentFactKey: attachmentKey,
      filename: file.name,
      mimeType: file.type || "application/pdf",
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
          setSettings(next);
          await store.saveSettings(next);
        }}
      />
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden">
      {/* Main 3-Pane Desktop Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Source List Sidebar — generous Claude Desktop scale */}
        <aside
          className="desktop-chrome flex w-64 shrink-0 flex-col border-r"
          style={{ background: "var(--bg-sidebar)" }}
        >
          <div data-tauri-drag-region className="border-b px-3.5 py-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ background: "var(--accent)" }}
                />
                <span className="text-[15px] font-semibold tracking-tight">OpenReturn</span>
              </div>
              <span
                className="rounded-md px-2 py-0.5 font-mono text-[11px] font-medium"
                style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)" }}
              >
                2025
              </span>
            </div>

            <select
              value={activeFilingId ?? ""}
              onChange={(e) => {
                if (e.target.value === "__new_blank__") {
                  void handleCreateBlank();
                } else if (e.target.value === "__new_sample__") {
                  void handleCreateSample();
                } else {
                  setActiveFilingId(e.target.value);
                }
              }}
              className="desktop-input h-9 w-full text-[13.5px] font-medium"
            >
              {filings.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.title}
                </option>
              ))}
              <option disabled>──────────</option>
              <option value="__new_blank__">+ New Blank 2025 Return</option>
              <option value="__new_sample__">+ Load Sample (Alex 2025)</option>
            </select>
          </div>

          {/* Navigation groups */}
          <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-3.5">
            <div>
              <div
                className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: "var(--text-tertiary)" }}
              >
                Filing
              </div>
              {(
                [
                  ["overview", "Overview", IconOverview, "⌘1"],
                  ["chat", "Cade CPA", IconChat, "⌘2"],
                  ["deductions", "Deductions", IconScale, "⌘3"],
                  ["forms", "Forms & PDFs", IconForms, "⌘4"],
                  ["ledger", "Ledger", IconLedger, "⌘5"],
                ] as const
              ).map(([id, label, Icon, shortcut]) => {
                const active = section === id;
                return (
                  <button
                    key={id}
                    onClick={() => setSection(id)}
                    className="mb-0.5 flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[14px] font-medium transition-colors hover:bg-[var(--bg-hover)]"
                    style={{
                      background: active ? "var(--bg-active)" : undefined,
                      color: active ? "var(--accent-fg)" : "var(--text-primary)",
                    }}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-[17px] w-[17px] opacity-85" />
                      <span>{label}</span>
                    </span>
                    <span className="font-mono text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                      {shortcut}
                    </span>
                  </button>
                );
              })}
            </div>

            <div>
              <div
                className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: "var(--text-tertiary)" }}
              >
                Tax Law &amp; Corpus
              </div>
              {(
                [
                  ["ask", "Ask Tax Code", IconAsk, "⌘6"],
                  ["library", "Reference Library", IconLibrary, "⌘7"],
                ] as const
              ).map(([id, label, Icon, shortcut]) => {
                const active = section === id;
                return (
                  <button
                    key={id}
                    onClick={() => setSection(id)}
                    className="mb-0.5 flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[14px] font-medium transition-colors hover:bg-[var(--bg-hover)]"
                    style={{
                      background: active ? "var(--bg-active)" : undefined,
                      color: active ? "var(--accent-fg)" : "var(--text-primary)",
                    }}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-[17px] w-[17px] opacity-85" />
                      <span>{label}</span>
                    </span>
                    <span className="font-mono text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                      {shortcut}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Bottom Settings + 1-click Light/Dark Toggle */}
          <div className="flex items-center gap-1.5 border-t p-2.5">
            <button
              onClick={() => setSection("settings")}
              className="flex flex-1 items-center justify-between rounded-lg px-2.5 py-2 text-[14px] font-medium hover:bg-[var(--bg-hover)]"
              style={{
                background: section === "settings" ? "var(--bg-active)" : undefined,
                color: section === "settings" ? "var(--accent-fg)" : "var(--text-primary)",
              }}
            >
              <span className="flex items-center gap-2.5">
                <IconSettings className="h-[17px] w-[17px] opacity-85" />
                <span>Settings</span>
              </span>
              <span className="font-mono text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                ⌘,
              </span>
            </button>

            <button
              onClick={() => void toggleLightDark()}
              title={resolvedTheme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border hover:bg-[var(--bg-hover)]"
              style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
            >
              {resolvedTheme === "dark" ? (
                <IconSun className="h-[17px] w-[17px]" />
              ) : (
                <IconMoon className="h-[17px] w-[17px]" />
              )}
            </button>
          </div>
        </aside>

        {/* Center Window Toolbar + Primary Content + Collapsible Inspector */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header
            data-tauri-drag-region
            className="desktop-chrome flex h-13 shrink-0 items-center justify-between border-b px-5"
            style={{ background: "var(--bg-toolbar)" }}
          >
            <div className="flex items-center gap-2.5">
              <h1 className="text-[16px] font-semibold">{SECTION_TITLES[section]}</h1>
              {activeFiling && section !== "ask" && section !== "library" && section !== "settings" && (
                <span className="text-[14px]" style={{ color: "var(--text-tertiary)" }}>
                  — {activeFiling.title}
                </span>
              )}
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
                onClick={() => setInspectorOpen((v) => !v)}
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
              {section === "overview" && (
                <OverviewView
                  filing={activeFiling}
                  summary={summary}
                  factCount={facts.length}
                  decisions={decisions}
                  openQuestions={openQuestions}
                  priorYearRuns={priorYearRuns}
                  priorYearBusyStage={priorYearBusyStage}
                  onUploadPriorYearPdf={(file) => void handleUploadPriorYearPdf(file)}
                  onAttachRequiredDoc={(key, file) => void handleAttachRequiredDoc(key, file)}
                  onNavigate={setSection}
                  onSelectForm={setSelectedFormId}
                  onCreateBlank={() => void handleCreateBlank()}
                  onCreateSample={() => void handleCreateSample()}
                />
              )}
              {section === "chat" && activeFiling && (
                <ChatWorkspace
                  kernel={kernel}
                  store={store}
                  filing={activeFiling}
                  conversation="return"
                  summary={summary}
                  cadeModel={cadeModel}
                  judgeModel={judgeModel}
                  onPlanChanged={setPlan}
                  onStateMutated={() => refreshFilingState(activeFiling)}
                />
              )}
              {section === "deductions" && activeFiling && (
                <ChatWorkspace
                  kernel={kernel}
                  store={store}
                  filing={activeFiling}
                  conversation="deductions"
                  summary={summary}
                  cadeModel={cadeModel}
                  judgeModel={judgeModel}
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
                  selectedFormId={selectedFormId}
                  onSelectForm={setSelectedFormId}
                  onSavedDraft={() => void refreshFilingState(activeFiling)}
                />
              )}
              {section === "ledger" && (
                <LedgerView
                  kernel={kernel}
                  store={store}
                  filing={activeFiling}
                  summary={summary}
                  facts={facts}
                  decisions={decisions}
                  openQuestions={openQuestions}
                  requestedActions={requestedActions}
                  documents={documents}
                  priorYearRuns={priorYearRuns}
                  priorYearBusyStage={priorYearBusyStage}
                  onUploadPriorYearPdf={(file) => void handleUploadPriorYearPdf(file)}
                  onAttachRequiredDoc={(key, file) => void handleAttachRequiredDoc(key, file)}
                  selectedDecisionId={selectedDecisionId}
                  onSelectDecision={setSelectedDecisionId}
                  onMutated={async () => {
                    await refreshFilingState(activeFiling);
                  }}
                />
              )}
              {section === "ask" && (
                <AskView kernel={kernel} store={store} judgeModel={judgeModel} />
              )}
              {section === "library" && (
                <LibraryView kernel={kernel} corpusStatus={corpusStatus} />
              )}
              {section === "settings" && (
                <SettingsView
                  kernel={kernel}
                  corpusStatus={corpusStatus}
                  settings={settings}
                  onSaveSettings={async (next) => {
                    await store.saveSettings(next);
                    setSettings(next);
                  }}
                />
              )}
            </main>

            {showInspector && (
              <InspectorPane
                section={section}
                kernel={kernel}
                store={store}
                filing={activeFiling}
                summary={summary}
                plan={plan}
                openQuestions={openQuestions}
                requestedActions={requestedActions}
                decisions={decisions}
                selectedDecisionId={selectedDecisionId}
                selectedFormId={selectedFormId}
                judgeModel={judgeModel}
                onMutated={async () => {
                  await refreshFilingState(activeFiling);
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Native Bottom Status Bar */}
      <footer
        className="desktop-chrome flex h-7 shrink-0 items-center justify-between border-t px-3.5 text-[12px]"
        style={{ background: "var(--bg-toolbar)", color: "var(--text-tertiary)" }}
      >
        <div className="flex items-center gap-3.5">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ background: "var(--positive-fg)" }}
            />
            <span>Protected Engine Worker</span>
            {summary && <span className="tabular-nums font-mono">({summary.elapsedMs} ms)</span>}
          </span>
          {corpusStatus?.corpusExists && (
            <span className="border-l pl-3.5">
              Corpus: {corpusStatus.corpusDocCount} docs · {corpusStatus.corpusSizeMb} MB
            </span>
          )}
        </div>
        <div className="flex items-center gap-3.5 font-mono text-[12px]">
          <span>
            {settings.provider}/{settings.model}
          </span>
          <span className="border-l pl-3.5">
            {kernel.mode === "tauri" ? "Local Single-User" : "Preview"}
          </span>
        </div>
      </footer>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        kernel={kernel}
        summary={summary}
        onNavigate={setSection}
        onSelectForm={setSelectedFormId}
      />
    </div>
  );
}
