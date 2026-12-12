import { useEffect, useState } from "react";
import type { DesktopSettings } from "../core/filingStore";
import type { CorpusStatus, DesktopKernel, ProviderId } from "../kernel/types";

const PROVIDER_OPTIONS: Array<{ id: ProviderId; label: string; defaultModel: string }> = [
  { id: "anthropic", label: "Anthropic (Claude)", defaultModel: "claude-sonnet-4-6" },
  { id: "openai", label: "OpenAI", defaultModel: "gpt-4.1" },
  { id: "ollama", label: "Ollama (Local)", defaultModel: "qwen3-vl:8b" },
];

export function SettingsView(props: {
  kernel: DesktopKernel;
  corpusStatus: CorpusStatus | null;
  settings: DesktopSettings;
  onSaveSettings: (next: DesktopSettings) => Promise<void>;
}) {
  const { kernel, corpusStatus, settings, onSaveSettings } = props;
  const [draft, setDraft] = useState<DesktopSettings>(settings);
  const [keyProvider, setKeyProvider] = useState<ProviderId>("anthropic");
  const [keyInput, setKeyInput] = useState("");
  const [hasKey, setHasKey] = useState<Record<ProviderId, boolean>>({
    anthropic: false,
    openai: false,
    google: false,
    ollama: false,
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    void Promise.all(
      (["anthropic", "openai", "google"] as ProviderId[]).map(async (p) => [
        p,
        await kernel.keychain.hasKey(p).catch(() => false),
      ]),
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
    setStatusMsg(
      `Saved ${keyProvider} API key to the OS Keychain (injected by Rust; never exposed to JS).`,
    );
  }

  async function deleteKeychainSecret() {
    await kernel.keychain.deleteKey(keyProvider);
    setHasKey((prev) => ({ ...prev, [keyProvider]: false }));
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
        <section className="space-y-4 rounded-xl border p-5" style={{ background: "var(--bg-panel)" }}>
          <h2 className="text-[12.5px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
            AI Models (Customizable)
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[13.5px] font-medium">Cade CPA Provider</label>
              <select
                value={draft.provider}
                onChange={(e) => {
                  const provider = e.target.value as ProviderId;
                  const match = PROVIDER_OPTIONS.find((p) => p.id === provider);
                  void persistSettings({
                    ...draft,
                    provider,
                    model: match?.defaultModel ?? draft.model,
                  });
                }}
                className="desktop-input w-full"
              >
                {PROVIDER_OPTIONS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[13.5px] font-medium">Cade Model ID</label>
              <input
                value={draft.model}
                onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                onBlur={() => void persistSettings(draft)}
                className="desktop-input w-full font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[13.5px] font-medium">Canon Judge Provider</label>
              <select
                value={draft.judgeProvider}
                onChange={(e) => {
                  const judgeProvider = e.target.value as ProviderId;
                  void persistSettings({
                    ...draft,
                    judgeProvider,
                    judgeModel:
                      judgeProvider === "anthropic"
                        ? "claude-haiku-4-5"
                        : judgeProvider === "openai"
                          ? "gpt-4.1-mini"
                          : "qwen3:8b",
                  });
                }}
                className="desktop-input w-full"
              >
                {PROVIDER_OPTIONS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[13.5px] font-medium">Canon Judge Model ID</label>
              <input
                value={draft.judgeModel}
                onChange={(e) => setDraft({ ...draft, judgeModel: e.target.value })}
                onBlur={() => void persistSettings(draft)}
                className="desktop-input w-full font-mono"
              />
            </div>
          </div>

          {(draft.provider === "ollama" || draft.judgeProvider === "ollama") && (
            <div className="space-y-1.5">
              <label className="text-[13.5px] font-medium">Local Ollama Base URL</label>
              <input
                value={draft.ollamaUrl}
                onChange={(e) => setDraft({ ...draft, ollamaUrl: e.target.value })}
                onBlur={() => void persistSettings(draft)}
                className="desktop-input w-full font-mono"
              />
            </div>
          )}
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
            {(["anthropic", "openai", "google"] as ProviderId[]).map((p) => (
              <button
                key={p}
                onClick={() => setKeyProvider(p)}
                className="desktop-btn capitalize"
                style={{
                  borderColor: keyProvider === p ? "var(--accent)" : undefined,
                  background: keyProvider === p ? "var(--bg-active)" : undefined,
                  color: keyProvider === p ? "var(--accent-fg)" : undefined,
                }}
              >
                <span>{p}</span>
                <span className="text-[11px]">{hasKey[p] ? "●" : "○"}</span>
              </button>
            ))}
          </div>

          <div className="flex gap-2.5">
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder={`Enter ${keyProvider} API key…`}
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
              Local Databases (Single-User Desktop)
            </h2>
            {kernel.db.exportBackup && (
              <button onClick={() => void exportBackup()} className="desktop-btn">
                Export app.db Backup…
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-y-2.5">
            <span style={{ color: "var(--text-secondary)" }}>Unified app.db</span>
            <span className="col-span-2 truncate font-mono text-[13px]">
              {corpusStatus?.appDbPath ?? "—"}
            </span>
            <span style={{ color: "var(--text-secondary)" }}>IRS/FTB corpus.db</span>
            <span className="col-span-2 font-mono text-[13px]">
              {corpusStatus?.corpusExists
                ? `${corpusStatus.corpusDocCount} docs · ${corpusStatus.corpusBlockCount.toLocaleString()} blocks (${corpusStatus.corpusSizeMb} MB)`
                : "Not installed"}
            </span>
            <span style={{ color: "var(--text-secondary)" }}>Federal Law DB</span>
            <span className="col-span-2 font-mono text-[13px]">
              {corpusStatus?.federalLawExists
                ? `${corpusStatus.federalLawDocCount} docs (IRC + Treasury Regs)`
                : "Not installed"}
            </span>
            <span style={{ color: "var(--text-secondary)" }}>California Law DB</span>
            <span className="col-span-2 font-mono text-[13px]">
              {corpusStatus?.caLawExists
                ? `${corpusStatus.caLawDocCount} docs (CA Revenue & Taxation Code)`
                : "Not installed"}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
