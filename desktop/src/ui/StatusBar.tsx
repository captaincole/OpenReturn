/*
 * The bottom status bar. Each item is a button: it opens a small panel with the
 * detail behind the one-line status and the actions on it.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { DesktopSettings } from "../core/filingStore";
import { providerLabel } from "../core/modelConfig";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { CorpusStatus, DesktopKernel } from "../kernel/types";
import { LIBRARY_NAMES, librariesOf, libraryIsOn, libraryVersion } from "./libraryInfo";
import { LibraryManager } from "./LibraryManager";
import { ModelSettings } from "./ModelSettings";

type PanelId = "engine" | "library" | "model" | "data";

function StatusItem(props: {
  open: boolean;
  onToggle: () => void;
  align: "left" | "right";
  label: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="relative flex h-full items-center">
      <button
        onClick={props.onToggle}
        title={props.title}
        className="flex h-full items-center gap-1.5 px-2.5 hover:bg-[var(--bg-hover)]"
        style={{
          background: props.open ? "var(--bg-active)" : undefined,
          color: props.open ? "var(--accent-fg)" : undefined,
        }}
      >
        {props.label}
      </button>
      {props.open && (
        <div
          className="absolute bottom-full z-40 mb-1.5 max-h-[70vh] w-[440px] overflow-y-auto rounded-xl border p-4 text-[13.5px] shadow-2xl"
          style={{
            [props.align]: 0,
            background: "var(--bg-panel)",
            borderColor: "var(--border-strong)",
            color: "var(--text-primary)",
            userSelect: "text",
          }}
        >
          {props.children}
        </div>
      )}
    </div>
  );
}

function Dot(props: { on: boolean; warn?: boolean }) {
  const color = props.warn
    ? "var(--warning-fg)"
    : props.on
      ? "var(--positive-fg)"
      : "var(--border-strong)";
  return <span className="inline-block h-2 w-2 rounded-full" style={{ background: color }} />;
}

function PanelTitle(props: { children: ReactNode }) {
  return <div className="mb-2.5 text-[14.5px] font-semibold">{props.children}</div>;
}

/** The state that each item of the bar shares: whether its panel is open, and the way to toggle it. */
interface PanelState {
  open: boolean;
  onToggle: () => void;
}

function EngineStatus(props: PanelState & { summary: EngineEvaluationSummary | null }) {
  const { summary } = props;
  return (
    <StatusItem
      open={props.open}
      onToggle={props.onToggle}
      align="left"
      title="The tax engine"
      label={
        <>
          <Dot on />
          <span>Tax engine</span>
          {summary && <span className="font-mono tabular-nums">{summary.elapsedMs} ms</span>}
        </>
      }
    >
      <PanelTitle>Tax engine</PanelTitle>
      <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        The engine computes every form line from your recorded facts. It runs on this computer, in
        its own worker, with no network and no model.
      </p>
      {summary && (
        <dl className="mt-3 grid grid-cols-2 gap-y-1.5">
          <dt style={{ color: "var(--text-secondary)" }}>Tax year</dt>
          <dd className="tabular-nums">{summary.taxYear}</dd>
          <dt style={{ color: "var(--text-secondary)" }}>Last calculation</dt>
          <dd className="tabular-nums">{summary.elapsedMs} ms</dd>
          <dt style={{ color: "var(--text-secondary)" }}>Forms on this return</dt>
          <dd className="tabular-nums">{summary.forms.filter((form) => form.required).length}</dd>
          <dt style={{ color: "var(--text-secondary)" }}>Answers still needed</dt>
          <dd className="tabular-nums">
            {summary.pendingFactCount + summary.pendingDecisionCount}
          </dd>
        </dl>
      )}
    </StatusItem>
  );
}

function LibraryStatusItem(
  props: PanelState & {
    kernel: DesktopKernel;
    corpusStatus: CorpusStatus | null;
    settings: DesktopSettings;
    onSaveSettings: (next: DesktopSettings) => Promise<void>;
    onLibrariesChanged: () => Promise<void>;
  },
) {
  const { corpusStatus, settings } = props;
  const libraries = librariesOf(corpusStatus);
  const corpus = libraries.find((library) => library.library === "corpus");
  return (
    <StatusItem
      open={props.open}
      onToggle={props.onToggle}
      align="left"
      title="The reference libraries"
      label={
        libraries.length === 0 ? (
          <span>No library</span>
        ) : (
          <>
            <span>Library: {corpus ? libraryVersion(corpus) : "not installed"}</span>
            {libraries
              .filter((library) => library.library !== "corpus")
              .map((library) => (
                <span key={library.library} className="ml-1.5 flex items-center gap-1.5">
                  <Dot on={library.exists && libraryIsOn(library.library, settings)} />
                  {LIBRARY_NAMES[library.library].short}
                </span>
              ))}
          </>
        )
      }
    >
      <PanelTitle>Reference libraries</PanelTitle>
      <LibraryManager
        kernel={props.kernel}
        corpusStatus={corpusStatus}
        settings={settings}
        onSaveSettings={props.onSaveSettings}
        onLibrariesChanged={props.onLibrariesChanged}
      />
    </StatusItem>
  );
}

function ModelStatus(
  props: PanelState & {
    kernel: DesktopKernel;
    settings: DesktopSettings;
    modelReady: boolean;
    onSaveSettings: (next: DesktopSettings) => Promise<void>;
    onKeysChanged: () => void;
    onOpenSettings: () => void;
  },
) {
  const { settings, modelReady } = props;
  return (
    <StatusItem
      open={props.open}
      onToggle={props.onToggle}
      align="right"
      title="The model Cade uses"
      label={
        modelReady ? (
          <span className="font-mono">
            {settings.provider}/{settings.model}
          </span>
        ) : (
          <>
            <Dot on={false} warn />
            <span style={{ color: "var(--warning-fg)" }}>No model connected</span>
          </>
        )
      }
    >
      <PanelTitle>Models</PanelTitle>
      {!modelReady && (
        <p className="mb-3 leading-relaxed" style={{ color: "var(--warning-fg)" }}>
          {providerLabel(settings.provider)} has no key or address yet. Your data stays readable;
          Cade cannot answer until a model is connected.
        </p>
      )}
      <ModelSettings
        kernel={props.kernel}
        settings={settings}
        onSaveSettings={props.onSaveSettings}
        onKeysChanged={props.onKeysChanged}
      />
      <button onClick={props.onOpenSettings} className="desktop-btn mt-4 h-8 px-3 text-[12.5px]">
        All settings…
      </button>
    </StatusItem>
  );
}

function DataStatus(
  props: PanelState & { kernel: DesktopKernel; appDbPath?: string; onOpenSettings: () => void },
) {
  return (
    <StatusItem
      open={props.open}
      onToggle={props.onToggle}
      align="right"
      title="Where your data is"
      label={<span>{props.kernel.mode === "tauri" ? "On this computer" : "Preview"}</span>}
    >
      <PanelTitle>Your data</PanelTitle>
      <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        Returns, facts and documents are in one file on this computer. Only the messages you send to
        Cade go to the model you chose.
      </p>
      <div className="mt-2.5 font-mono text-[12px] break-all">{props.appDbPath ?? "—"}</div>
      <button onClick={props.onOpenSettings} className="desktop-btn mt-3.5 h-8 px-3 text-[12.5px]">
        Back up or change settings…
      </button>
    </StatusItem>
  );
}

export function StatusBar(props: {
  kernel: DesktopKernel;
  summary: EngineEvaluationSummary | null;
  corpusStatus: CorpusStatus | null;
  settings: DesktopSettings;
  modelReady: boolean;
  onSaveSettings: (next: DesktopSettings) => Promise<void>;
  onLibrariesChanged: () => Promise<void>;
  onOpenSettings: () => void;
  onKeysChanged: () => void;
}) {
  const { kernel, corpusStatus, settings } = props;
  const [openPanel, setOpenPanel] = useState<PanelId | null>(null);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!openPanel) return;
    const onDown = (event: MouseEvent) => {
      if (!barRef.current?.contains(event.target as Node)) setOpenPanel(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenPanel(null);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [openPanel]);

  const toggle = (id: PanelId) => () => setOpenPanel((current) => (current === id ? null : id));
  const panel = (id: PanelId): PanelState => ({ open: openPanel === id, onToggle: toggle(id) });
  const openSettings = () => {
    setOpenPanel(null);
    props.onOpenSettings();
  };

  return (
    <footer
      ref={barRef}
      className="desktop-chrome flex h-7 shrink-0 items-center justify-between border-t px-1 text-[12px]"
      style={{ background: "var(--bg-toolbar)", color: "var(--text-tertiary)" }}
    >
      <div className="flex h-full items-center">
        <EngineStatus {...panel("engine")} summary={props.summary} />
        <LibraryStatusItem
          {...panel("library")}
          kernel={kernel}
          corpusStatus={corpusStatus}
          settings={settings}
          onSaveSettings={props.onSaveSettings}
          onLibrariesChanged={props.onLibrariesChanged}
        />
      </div>

      <div className="flex h-full items-center">
        <ModelStatus
          {...panel("model")}
          kernel={kernel}
          settings={settings}
          modelReady={props.modelReady}
          onSaveSettings={props.onSaveSettings}
          onKeysChanged={props.onKeysChanged}
          onOpenSettings={openSettings}
        />
        <DataStatus
          {...panel("data")}
          kernel={kernel}
          appDbPath={corpusStatus?.appDbPath}
          onOpenSettings={openSettings}
        />
      </div>
    </footer>
  );
}
