/*
 * The first screen of the desktop app: the person enters the key of their model
 * provider (or the address of their own Ollama server). The key goes to the OS
 * keychain through Rust, encrypted at rest by the system, and never returns to
 * this WebView: the Rust side adds it to each model request.
 */
import { useState, type ReactNode } from "react";
import type { DesktopSettings } from "../core/filingStore";
import type { DesktopKernel, ProviderId } from "../kernel/types";
import { DevPresetButtons } from "./ModelSettings";

const CHOICES: Array<{
  id: ProviderId;
  label: string;
  model: string;
  judgeModel: string;
  hint: string;
}> = [
  {
    id: "anthropic",
    label: "Anthropic",
    model: "claude-haiku-5-5",
    judgeModel: "claude-haiku-5-5",
    hint: "An API key from console.anthropic.com (starts with sk-ant-).",
  },
  {
    id: "openai",
    label: "OpenAI",
    model: "gpt-4.1",
    judgeModel: "gpt-4.1-mini",
    hint: "An API key from platform.openai.com (starts with sk-).",
  },
  {
    id: "ollama",
    label: "Ollama",
    model: "qwen4",
    judgeModel: "qwen4",
    hint: "A model on your own computer or network. No key is needed.",
  },
];

function SetupCard(props: { children: ReactNode }) {
  return (
    <div
      className="flex h-screen items-center justify-center p-8"
      style={{ background: "var(--bg-canvas)" }}
    >
      <div
        className="w-full max-w-[520px] space-y-5 rounded-2xl border p-7"
        style={{ background: "var(--bg-panel)" }}
      >
        <div>
          <h1 className="text-[22px] font-semibold">Set up OpenReturn</h1>
          <p className="mt-1.5 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Cade needs a model to talk to. Your key stays on this computer, encrypted in the system
            keychain. You can change it later in Settings.
          </p>
        </div>

        {props.children}
      </div>
    </div>
  );
}

function ProviderPicker(props: { picked: ProviderId; onPick: (id: ProviderId) => void }) {
  return (
    <div className="inline-flex rounded-lg border p-1 text-[14px]">
      {CHOICES.map((choice) => (
        <button
          key={choice.id}
          type="button"
          onClick={() => props.onPick(choice.id)}
          className="rounded-md px-4 py-1.5 font-medium"
          style={
            props.picked === choice.id
              ? { background: "var(--accent)", color: "var(--accent-text)" }
              : { color: "var(--text-secondary)" }
          }
        >
          {choice.label}
        </button>
      ))}
    </div>
  );
}

function ModelNameField(props: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[13.5px] font-medium" htmlFor="model">
        Model
      </label>
      <input
        id="model"
        className="desktop-input w-full"
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </div>
  );
}

function SetupButtons(props: { saving: boolean; onSave: () => void; onSkip: () => void }) {
  const { saving } = props;
  return (
    <>
      <button
        type="button"
        onClick={props.onSave}
        disabled={saving}
        className="w-full rounded-lg py-2.5 text-[15px] font-semibold"
        style={{ background: "var(--accent)", color: "var(--accent-text)" }}
      >
        {saving ? "Saving…" : "Continue"}
      </button>
      <button
        type="button"
        onClick={props.onSkip}
        className="w-full text-center text-[13.5px] hover:underline"
        style={{ color: "var(--text-secondary)" }}
      >
        Skip for now. You can read your data without a model.
      </button>
    </>
  );
}

export function KeySetupView(props: {
  kernel: DesktopKernel;
  settings: DesktopSettings;
  onDone: (next: DesktopSettings) => Promise<void>;
}) {
  const { kernel, settings, onDone } = props;
  const [provider, setProvider] = useState<ProviderId>(
    settings.provider === "google" ? "anthropic" : settings.provider,
  );
  const choice = CHOICES.find((choice) => choice.id === provider) ?? CHOICES[0];
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(choice.model);
  const [ollamaUrl, setOllamaUrl] = useState(settings.ollamaUrl);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function pick(id: ProviderId) {
    setProvider(id);
    setModel(CHOICES.find((choice) => choice.id === id)?.model ?? "");
    setError(null);
  }

  async function save() {
    setError(null);
    if (provider !== "ollama" && !apiKey.trim()) {
      setError("Enter the API key.");
      return;
    }
    if (!model.trim()) {
      setError("Enter the model name.");
      return;
    }
    setSaving(true);
    try {
      if (provider !== "ollama") await kernel.keychain.setKey(provider, apiKey.trim());
      await onDone({
        ...settings,
        provider,
        model: model.trim(),
        judgeProvider: provider,
        judgeModel: provider === "ollama" ? model.trim() : choice.judgeModel,
        ollamaUrl: ollamaUrl.trim(),
        setupDone: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <SetupCard>
      <DevPresetButtons onPick={(apply) => void onDone({ ...apply(settings), setupDone: true })} />

      <ProviderPicker picked={provider} onPick={pick} />
      <p className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
        {choice.hint}
      </p>

      {provider === "ollama" ? (
        <div className="space-y-1.5">
          <label className="text-[13.5px] font-medium" htmlFor="ollama-url">
            Ollama address
          </label>
          <input
            id="ollama-url"
            className="desktop-input w-full"
            value={ollamaUrl}
            onChange={(event) => setOllamaUrl(event.target.value)}
            placeholder="http://127.0.0.1:11434/v1"
          />
        </div>
      ) : (
        <div className="space-y-1.5">
          <label className="text-[13.5px] font-medium" htmlFor="api-key">
            API key
          </label>
          <input
            id="api-key"
            type="password"
            autoComplete="off"
            className="desktop-input w-full"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
          />
        </div>
      )}

      <ModelNameField value={model} onChange={setModel} />

      {error && (
        <div className="text-[13.5px]" style={{ color: "var(--danger-fg)" }}>
          {error}
        </div>
      )}

      <SetupButtons
        saving={saving}
        onSave={() => void save()}
        onSkip={() => void onDone({ ...settings, setupDone: true })}
      />
    </SetupCard>
  );
}
