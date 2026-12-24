/*
 * Which model Cade and the Canon judges use, and where it runs: a provider with
 * a key, an Ollama server (this computer or the network), or any server that
 * speaks the OpenAI chat completions API.
 */
import { useCallback, useEffect, useState } from "react";
import { applyPreset, devModelPresets } from "../core/devPresets";
import type { DesktopSettings, ReasoningEffort } from "../core/filingStore";
import { PROVIDERS } from "../core/modelConfig";
import type { DesktopKernel, KeySource, ProviderId } from "../kernel/types";
import { modelErrorText } from "./format";

const LABEL = "text-[13.5px] font-medium";

export function DevPresetButtons(props: {
  onPick: (apply: (s: DesktopSettings) => DesktopSettings) => void;
}) {
  const presets = devModelPresets();
  if (presets.length === 0) return null;
  return (
    <div className="rounded-lg border border-dashed p-3">
      <div
        className="text-[12px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Development presets
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {presets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            title={`${preset.url ?? preset.provider} · ${preset.model}`}
            onClick={() => props.onPick((settings) => applyPreset(settings, preset))}
            className="desktop-btn h-8 px-3 text-[12.5px]"
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Where this computer keeps a saved key, in the words its owner knows. */
function keyStoreName(): string {
  const platform = navigator.userAgent;
  if (platform.includes("Mac")) return "your Mac's Keychain";
  if (platform.includes("Windows")) return "Windows Credential Manager";
  return "this computer's keyring";
}

function withoutTrailingSlashes(address: string): string {
  let out = address.trim();
  while (out.endsWith("/")) out = out.slice(0, -1);
  return out;
}

type OwnServer = "ollama" | "custom";
type KeyState = Partial<Record<ProviderId, KeySource>>;

const KEY_HOLDERS: ProviderId[] = ["anthropic", "openai", "custom"];

const HINT = "text-[12.5px] leading-relaxed";

async function keySourceOf(kernel: DesktopKernel, provider: ProviderId): Promise<KeySource> {
  if (kernel.keychain.keySource)
    return kernel.keychain.keySource(provider).catch(() => "none" as const);
  const saved = await kernel.keychain.hasKey(provider).catch(() => false);
  return saved ? "keychain" : "none";
}

/** The key of one provider: saved or not, with the one action that fits. */
function KeyField(props: {
  kernel: DesktopKernel;
  provider: ProviderId;
  source: KeySource;
  optional: boolean;
  onChanged: () => void;
}) {
  const { kernel, provider, source, optional } = props;
  const saved = source === "keychain";
  const [value, setValue] = useState("");
  const [replacing, setReplacing] = useState(false);

  useEffect(() => {
    setValue("");
    setReplacing(false);
  }, [provider]);

  async function saveKey() {
    if (!value.trim()) return;
    await kernel.keychain.setKey(provider, value.trim());
    setValue("");
    setReplacing(false);
    props.onChanged();
  }

  async function removeKey() {
    await kernel.keychain.deleteKey(provider);
    props.onChanged();
  }

  if (source === "environment") {
    return (
      <div className="text-[13.5px]" style={{ color: "var(--positive-fg)" }}>
        ✓ Key taken from the environment this app was started with
      </div>
    );
  }

  if (saved && !replacing) {
    return (
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-[13.5px]" style={{ color: "var(--positive-fg)" }}>
          ✓ Key saved in {keyStoreName()}
        </span>
        <button
          type="button"
          onClick={() => setReplacing(true)}
          className="desktop-btn h-8 px-3 text-[12.5px]"
        >
          Replace
        </button>
        <button
          type="button"
          onClick={() => void removeKey()}
          className="desktop-btn h-8 px-3 text-[12.5px]"
        >
          Remove
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <label className={LABEL}>
        {optional ? "API key (only if the server needs one)" : "API key"}
      </label>
      <div className="flex gap-2.5">
        <input
          type="password"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Paste the key"
          className="desktop-input flex-1 font-mono"
        />
        <button
          type="button"
          disabled={!value.trim()}
          onClick={() => void saveKey()}
          className="desktop-btn desktop-btn-primary"
        >
          Save key
        </button>
        {replacing && (
          <button type="button" onClick={() => setReplacing(false)} className="desktop-btn">
            Cancel
          </button>
        )}
      </div>
      <div className={HINT} style={{ color: "var(--text-tertiary)" }}>
        The key is stored in {keyStoreName()}, not in a file.
      </div>
    </div>
  );
}

/** The address of a server the user runs or rents, with a test of the connection. */
function AddressField(props: {
  provider: OwnServer;
  value: string;
  result: string | undefined;
  onChange: (value: string) => void;
  onCommit: () => void;
  onTest: () => void;
}) {
  const local = props.provider === "ollama";
  return (
    <div className="space-y-1.5">
      <label className={LABEL}>Server address</label>
      <div className="flex gap-2.5">
        <input
          value={props.value}
          onChange={(event) => props.onChange(event.target.value)}
          onBlur={props.onCommit}
          placeholder={local ? "http://127.0.0.1:11434/v1" : "https://host.example/v1"}
          className="desktop-input flex-1 font-mono"
        />
        <button
          type="button"
          disabled={!props.value.trim()}
          onClick={props.onTest}
          className="desktop-btn"
        >
          Test
        </button>
      </div>
      {props.result && (
        <div className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
          {props.result}
        </div>
      )}
      <div className={HINT} style={{ color: "var(--text-tertiary)" }}>
        {local
          ? "The address ends in /v1. For Ollama on this computer, keep 127.0.0.1. For another computer on your network, use its address; its Ollama must listen on the network."
          : "Any server that speaks the OpenAI chat API. The address ends in /v1."}
      </div>
    </div>
  );
}

/** One agent's model: who provides it, its name, and only what that provider needs. */
function ModelBlock(props: {
  title: string;
  what: string;
  provider: ProviderId;
  model: string;
  sharedWith: string | null;
  onProvider: (provider: ProviderId) => void;
  onModel: (model: string) => void;
  onCommit: () => void;
  connection: React.ReactNode;
}) {
  return (
    <div className="space-y-3.5 rounded-lg border p-4" style={{ background: "var(--bg-canvas)" }}>
      <div>
        <div className="text-[15px] font-semibold">{props.title}</div>
        <div className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
          {props.what}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className={LABEL}>Provider</label>
          <select
            value={props.provider}
            onChange={(event) => props.onProvider(event.target.value as ProviderId)}
            className="desktop-input w-full"
          >
            {PROVIDERS.map((provider) => (
              <option key={provider.id} value={provider.id}>
                {provider.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className={LABEL}>Model name</label>
          <input
            value={props.model}
            onChange={(event) => props.onModel(event.target.value)}
            onBlur={props.onCommit}
            placeholder="the name the server knows the model by"
            className="desktop-input w-full font-mono"
          />
        </div>
      </div>
      {props.sharedWith ? (
        <div className={HINT} style={{ color: "var(--text-tertiary)" }}>
          Uses the same connection as {props.sharedWith}.
        </div>
      ) : (
        props.connection
      )}
    </div>
  );
}

export function ModelSettings(props: {
  kernel: DesktopKernel;
  settings: DesktopSettings;
  onSaveSettings: (next: DesktopSettings) => Promise<void>;
  onKeysChanged?: () => void;
}) {
  const { kernel, settings, onSaveSettings } = props;
  const [draft, setDraft] = useState(settings);
  const [testResult, setTestResult] = useState<Record<string, string>>({});
  const [hasKey, setHasKey] = useState<KeyState>({});

  useEffect(() => setDraft(settings), [settings]);

  const refreshKeys = useCallback(async () => {
    const pairs = await Promise.all(
      KEY_HOLDERS.map(async (id) => [id, await keySourceOf(kernel, id)] as const),
    );
    setHasKey(Object.fromEntries(pairs));
  }, [kernel]);

  useEffect(() => {
    void refreshKeys();
  }, [refreshKeys]);

  async function save(next: DesktopSettings) {
    setDraft(next);
    await onSaveSettings(next);
  }

  async function keysChanged() {
    await refreshKeys();
    props.onKeysChanged?.();
  }

  /* Asks the server for its model list: the quickest proof that the address is right. */
  async function testServer(provider: OwnServer, baseUrl: string) {
    setTestResult((prev) => ({ ...prev, [provider]: "Asking the server…" }));
    await onSaveSettings(draft);
    try {
      const res = await kernel.llm.jsonRequest({
        provider,
        url: `${withoutTrailingSlashes(baseUrl)}/models`,
        method: "GET",
        headers: {},
        body: "",
        keychainProvider: provider === "custom" ? "custom" : undefined,
      });
      if (res.status < 200 || res.status >= 300)
        throw new Error(`The server answered ${res.status}.`);
      const parsed = JSON.parse(res.body) as { data?: Array<{ id?: string }> };
      const names = (parsed.data ?? []).map((model) => model.id).filter(Boolean);
      setTestResult((prev) => ({
        ...prev,
        [provider]: `Connected. ${names.length} models: ${names.slice(0, 8).join(", ")}${names.length > 8 ? ", …" : ""}`,
      }));
    } catch (err) {
      setTestResult((prev) => ({ ...prev, [provider]: modelErrorText(err) }));
    }
  }

  function addressField(provider: OwnServer) {
    const value = provider === "ollama" ? draft.ollamaUrl : draft.customUrl;
    return (
      <AddressField
        provider={provider}
        value={value}
        result={testResult[provider]}
        onChange={(next) =>
          setDraft(
            provider === "ollama" ? { ...draft, ollamaUrl: next } : { ...draft, customUrl: next },
          )
        }
        onCommit={() => void save(draft)}
        onTest={() => void testServer(provider, value)}
      />
    );
  }

  function keyField(provider: ProviderId, optional: boolean) {
    return (
      <KeyField
        kernel={kernel}
        provider={provider}
        source={hasKey[provider] ?? "none"}
        optional={optional}
        onChanged={() => void keysChanged()}
      />
    );
  }

  /* Only what the chosen provider needs: a key, an address, or both. */
  function connectionOf(provider: ProviderId) {
    if (provider === "ollama") return addressField("ollama");
    if (provider === "custom") {
      return (
        <div className="space-y-3.5">
          {addressField("custom")}
          {keyField("custom", true)}
        </div>
      );
    }
    return keyField(provider, false);
  }

  const usesOwnServer = [draft.provider, draft.judgeProvider].some(
    (providerId) => providerId === "ollama" || providerId === "custom",
  );
  const judgesShareCade = draft.judgeProvider === draft.provider;

  return (
    <div className="space-y-4">
      <DevPresetButtons onPick={(apply) => void save(apply(draft))} />

      <ModelBlock
        title="Cade"
        what="The model you talk to about a return."
        provider={draft.provider}
        model={draft.model}
        sharedWith={null}
        onProvider={(provider) =>
          void save({
            ...draft,
            provider,
            model: PROVIDERS.find((item) => item.id === provider)?.model ?? "",
          })
        }
        onModel={(model) => setDraft({ ...draft, model })}
        onCommit={() => void save(draft)}
        connection={connectionOf(draft.provider)}
      />
      <ModelBlock
        title="Canon"
        what="The model that answers tax questions and checks Cade's decisions. A smaller model is enough."
        provider={draft.judgeProvider}
        model={draft.judgeModel}
        sharedWith={judgesShareCade ? "Cade" : null}
        onProvider={(judgeProvider) =>
          void save({
            ...draft,
            judgeProvider,
            judgeModel:
              PROVIDERS.find((provider) => provider.id === judgeProvider)?.judgeModel ?? "",
          })
        }
        onModel={(judgeModel) => setDraft({ ...draft, judgeModel })}
        onCommit={() => void save(draft)}
        connection={connectionOf(draft.judgeProvider)}
      />

      {usesOwnServer && (
        <div className="space-y-1.5">
          <label className={LABEL}>How long the model thinks</label>
          <div>
            <select
              value={draft.reasoningEffort}
              onChange={(event) =>
                void save({ ...draft, reasoningEffort: event.target.value as ReasoningEffort })
              }
              className="desktop-input w-56"
            >
              <option value="">The model&apos;s default</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div className={HINT} style={{ color: "var(--text-tertiary)" }}>
            For a model on your own server. Ollama takes the context size from the model, so choose
            a model tag that was built with the size you want.
          </div>
        </div>
      )}
    </div>
  );
}
