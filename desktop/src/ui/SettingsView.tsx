import type { AppModel } from "../core/state/appModel";
import { READ_HERE, settingsScreen, type Theme } from "../viewModels/settingsScreen";
import { LibraryManager } from "./LibraryManager";
import { ModelSettings } from "./ModelSettings";
import { useViewModel } from "./useViewModel";

function AppearanceSection(props: { theme: Theme; onTheme: (theme: Theme) => void }) {
  return (
    <section className="rounded-xl border p-5" style={{ background: "var(--bg-panel)" }}>
      <h2
        className="text-[12.5px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Appearance
      </h2>
      <div className="mt-3.5 flex items-center justify-between gap-4">
        <div>
          <div className="text-[15px] font-medium">Window Theme</div>
          <div className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
            Follow your OS appearance or pin Light / Dark mode (OpenReturn violet palette).
          </div>
        </div>
        <div
          className="inline-flex rounded-lg border p-1 text-[13.5px]"
          style={{ background: "var(--bg-canvas)" }}
        >
          {(["light", "dark", "system"] as const).map((theme) => (
            <button
              key={theme}
              onClick={() => props.onTheme(theme)}
              className="rounded-md px-3.5 py-1.5 font-medium capitalize"
              style={{
                background: props.theme === theme ? "var(--bg-active)" : "transparent",
                color: props.theme === theme ? "var(--accent-fg)" : "var(--text-secondary)",
              }}
            >
              {theme}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function DocumentsSection(props: { readHere: boolean; onChange: (enabled: boolean) => void }) {
  return (
    <section
      id="settings-documents"
      className="rounded-xl border p-5"
      style={{ background: "var(--bg-panel)" }}
    >
      <h2
        className="text-[12.5px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Your Documents
      </h2>
      <label className="mt-3.5 flex items-start gap-3">
        <input
          type="checkbox"
          checked={props.readHere}
          onChange={(event) => props.onChange(event.target.checked)}
          className="mt-1 h-4 w-4 shrink-0"
        />
        <span className="text-[15px] font-medium">{READ_HERE}</span>
      </label>
      <div
        className="mt-1.5 space-y-2 pl-7 text-[13.5px] leading-relaxed"
        style={{ color: "var(--text-secondary)" }}
      >
        <p>
          A file you give Cade in a return is read here. The model gets its text, never the file,
          and a stand-in such as [SSN-1] for each name, employer, address, ID or account number,
          birth date and contact detail that is found in the file or in what you type. Ask also
          hides details found in any of your own returns. Amounts are sent. A photo takes some
          seconds a page, and a poor one is refused.
        </p>
        <p>
          This can miss something: a name that nothing marks as one, a number with no label, a
          misread scan. The Documents page and Analyze a Return would send the file itself, so they
          read nothing while this is on.
        </p>
      </div>
    </section>
  );
}

function DataSection(props: { dataPath: string | null; onExport: (() => void) | null }) {
  return (
    <section
      className="space-y-3.5 rounded-xl border p-5 text-[14px]"
      style={{ background: "var(--bg-panel)" }}
    >
      <div className="flex items-center justify-between">
        <h2
          className="text-[12.5px] font-semibold tracking-wider uppercase"
          style={{ color: "var(--text-tertiary)" }}
        >
          Your Data
        </h2>
        {props.onExport && (
          <button onClick={props.onExport} className="desktop-btn">
            Export app.db Backup…
          </button>
        )}
      </div>
      <div className="grid grid-cols-3 gap-y-2.5">
        <span style={{ color: "var(--text-secondary)" }}>Your data (app.db)</span>
        <span
          className="col-span-2 truncate font-mono text-[13px]"
          title={props.dataPath ?? undefined}
        >
          {props.dataPath ?? "—"}
        </span>
      </div>
    </section>
  );
}

export function SettingsView({ model }: { model: AppModel }) {
  const [state, actions] = useViewModel(() => settingsScreen(model));
  const { notice } = state;

  return (
    <div className="h-full overflow-y-auto p-8">
      <div className="mx-auto max-w-[740px] space-y-6">
        {notice && (
          <div
            className="rounded-xl border px-4 py-3 text-[14px]"
            style={
              notice.failed
                ? { background: "var(--danger-bg)", color: "var(--danger-fg)" }
                : { background: "var(--positive-bg)", color: "var(--positive-fg)" }
            }
          >
            {notice.text}
          </div>
        )}

        {/* Appearance */}
        <AppearanceSection theme={state.theme} onTheme={actions.pickTheme} />

        {/* Models */}
        <section
          id="settings-models"
          className="space-y-4 rounded-xl border p-5"
          style={{ background: "var(--bg-panel)" }}
        >
          <h2
            className="text-[12.5px] font-semibold tracking-wider uppercase"
            style={{ color: "var(--text-tertiary)" }}
          >
            Models
          </h2>
          <ModelSettings model={model} />
        </section>

        {/* What the model gets to see */}
        <DocumentsSection readHere={state.readHere} onChange={actions.readHere} />

        {/* Local Data */}
        <DataSection dataPath={state.dataPath} onExport={state.canBackUp ? actions.backUp : null} />

        {/* Libraries */}
        <section
          id="settings-libraries"
          className="space-y-3.5 rounded-xl border p-5"
          style={{ background: "var(--bg-panel)" }}
        >
          <h2
            className="text-[12.5px] font-semibold tracking-wider uppercase"
            style={{ color: "var(--text-tertiary)" }}
          >
            Reference Libraries
          </h2>
          <LibraryManager model={model} />
        </section>
      </div>
    </div>
  );
}
