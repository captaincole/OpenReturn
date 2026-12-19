import { useEffect, useState } from "react";
import type { DesktopSettings } from "../core/filingStore";
import type { CorpusStatus, DesktopKernel, ProviderId } from "../kernel/types";
import { LibraryManager } from "./LibraryManager";
import { ModelSettings } from "./ModelSettings";

const KEY_PROVIDERS: Array<{ id: ProviderId; label: string }> = [
  { id: "anthropic", label: "Anthropic" },
  { id: "openai", label: "OpenAI" },
  { id: "google", label: "Google" },
  { id: "custom", label: "Custom server" },
];

export function SettingsView(props: {
  kernel: DesktopKernel;
  corpusStatus: CorpusStatus | null;
  settings: DesktopSettings;
  onSaveSettings: (next: DesktopSettings) => Promise<void>;
  onLibrariesChanged: () => Promise<void>;
  onKeysChanged: () => void;
}) {
  const { kernel, corpusStatus, settings, onSaveSettings, onLibrariesChanged, onKeysChanged } = props;
  const [draft, setDraft] = useState<DesktopSettings>(settings);
  const [keyProvider, setKeyProvider] = useState<ProviderId>("anthropic");
  const [keyInput, setKeyInput] = useState("");
  const [hasKey, setHasKey] = useState<Record<ProviderId, boolean>>({
    anthropic: false,
    openai: false,
    google: false,
    ollama: false,
    custom: false,
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    void Promise.all(
      KEY_PROVIDERS.map(async ({ id }) => [id, await kernel.keychain.hasKey(id).catch(() => false)]),
    ).then((pairs) => setHasKey((prev) => ({ ...prev, ...Object.fromEntries(pairs) })));
  }, [kernel]);

  async function persistSettings(next: DesktopSettings) {
    setDraft(next);
    await onSaveSettings(next);
    setStatusMsg("Preferences saved to local app.db.");
  }

  async function saveKeychainSecret() {
    if (!keyInput.trim()) return;
    await kernel.keychain.setKey(keyProvider, keyInput.trim());
    setKeyInput("");
    setHasKey((prev) => ({ ...prev, [keyProvider]: true }));
    onKeysChanged();
    setStatusMsg(
      `Saved ${keyProvider} API key to the OS Keychain (injected by Rust; never exposed to JS).`,
    );
  }

  async function deleteKeychainSecret() {
    await kernel.keychain.deleteKey(keyProvider);
    setHasKey((prev) => ({ ...prev, [keyProvider]: false }));
    onKeysChanged();
    setStatusMsg(`Removed ${keyProvider} API key from OS Keychain.`);
  }

  async function exportBackup() {
    if (!kernel.db.exportBackup) return;
    const saved = await kernel.db.exportBackup("openreturn-backup.db");
    if (saved) setStatusMsg(`Exported SQLite backup to ${saved}`);
  }

  return (
    <div className="h-full overflow-y-auto p-8">
      <div className="mx-auto max-w-[740px] space-y-6">
        {statusMsg && (
          <div
            className="rounded-xl border px-4 py-3 text-[14px]"
            style={{ background: "var(--positive-bg)", color: "var(--positive-fg)" }}
          >
            {statusMsg}
          </div>
        )}

        {/* Appearance */}
        <section className="rounded-xl border p-5" style={{ background: "var(--bg-panel)" }}>
          <h2 className="text-[12.5px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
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
              {(["light", "dark", "system"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => void persistSettings({ ...draft, theme: t })}
                  className="rounded-md px-3.5 py-1.5 font-medium capitalize"
                  style={{
                    background: draft.theme === t ? "var(--bg-active)" : "transparent",
                    color: draft.theme === t ? "var(--accent-fg)" : "var(--text-secondary)",
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Models */}
        <section id="settings-models" className="space-y-4 rounded-xl border p-5" style={{ background: "var(--bg-panel)" }}>
          <h2 className="text-[12.5px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
            AI Models
          </h2>
          <ModelSettings kernel={kernel} settings={settings} onSaveSettings={onSaveSettings} />
        </section>

        {/* OS Keychain */}
        <section className="space-y-3.5 rounded-xl border p-5" style={{ background: "var(--bg-panel)" }}>
          <div className="flex items-center justify-between">
            <h2 className="text-[12.5px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
              OS Keychain API Keys
            </h2>
            <span className="text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
              No .env files · Secrets stay in Rust
            </span>
          </div>

          <div className="flex gap-2">
            {KEY_PROVIDERS.map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setKeyProvider(id)}
                className="desktop-btn"
                style={{
                  borderColor: keyProvider === id ? "var(--accent)" : undefined,
                  background: keyProvider === id ? "var(--bg-active)" : undefined,
                  color: keyProvider === id ? "var(--accent-fg)" : undefined,
                }}
              >
                <span>{label}</span>
                <span className="text-[11px]">{hasKey[id] ? "●" : "○"}</span>
              </button>
            ))}
          </div>

          <div className="flex gap-2.5">
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder={`Enter the ${KEY_PROVIDERS.find((k) => k.id === keyProvider)?.label} API key…`}
              className="desktop-input flex-1 font-mono"
            />
            <button onClick={() => void saveKeychainSecret()} className="desktop-btn desktop-btn-primary">
              Save to Keychain
            </button>
            {hasKey[keyProvider] && (
              <button onClick={() => void deleteKeychainSecret()} className="desktop-btn">
                Remove
              </button>
            )}
          </div>
        </section>

        {/* Local Data */}
        <section className="space-y-3.5 rounded-xl border p-5 text-[14px]" style={{ background: "var(--bg-panel)" }}>
          <div className="flex items-center justify-between">
            <h2 className="text-[12.5px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
              Your Data
            </h2>
            {kernel.db.exportBackup && (
              <button onClick={() => void exportBackup()} className="desktop-btn">
                Export app.db Backup…
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-y-2.5">
            <span style={{ color: "var(--text-secondary)" }}>Your data (app.db)</span>
            <span className="col-span-2 truncate font-mono text-[13px]" title={corpusStatus?.appDbPath}>
              {corpusStatus?.appDbPath ?? "—"}
            </span>
          </div>
        </section>

        {/* Libraries */}
        <section id="settings-libraries" className="space-y-3.5 rounded-xl border p-5" style={{ background: "var(--bg-panel)" }}>
          <h2 className="text-[12.5px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
            Reference Libraries
          </h2>
          <LibraryManager
            kernel={kernel}
            corpusStatus={corpusStatus}
            settings={settings}
            onSaveSettings={onSaveSettings}
            onLibrariesChanged={onLibrariesChanged}
          />
        </section>
      </div>
    </div>
  );
}
