/*
 * Which model Cade and the Canon judges use, and where it runs: a provider with
 * a key, an Ollama server (this computer or the network), or any server that
 * speaks the OpenAI chat completions API.
 */
import { useEffect, useState } from "react";
import { applyPreset, devModelPresets } from "../core/devPresets";
import type { DesktopSettings, ReasoningEffort } from "../core/filingStore";
import { PROVIDERS } from "../core/modelConfig";
import type { DesktopKernel, ProviderId } from "../kernel/types";

const LABEL = "text-[13.5px] font-medium";

export function DevPresetButtons(props: { onPick: (apply: (s: DesktopSettings) => DesktopSettings) => void }) {
  const presets = devModelPresets();
  if (presets.length === 0) return null;
  return (
    <div className="rounded-lg border border-dashed p-3">
      <div className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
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

function ModelRow(props: {
  title: string;
  provider: ProviderId;
  model: string;
  onProvider: (provider: ProviderId) => void;
  onModel: (model: string) => void;
  onCommit: () => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-1.5">
        <label className={LABEL}>{props.title}</label>
        <select
          value={props.provider}
          onChange={(e) => props.onProvider(e.target.value as ProviderId)}
          className="desktop-input w-full"
        >
          {PROVIDERS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <label className={LABEL}>Model name</label>
        <input
          value={props.model}
          onChange={(e) => props.onModel(e.target.value)}
          onBlur={props.onCommit}
          placeholder="the name the server knows the model by"
          className="desktop-input w-full font-mono"
        />
      </div>
    </div>
  );
}

export function ModelSettings(props: {
  kernel: DesktopKernel;
  settings: DesktopSettings;
  onSaveSettings: (next: DesktopSettings) => Promise<void>;
}) {
  const { kernel, settings, onSaveSettings } = props;
  const [draft, setDraft] = useState(settings);
  const [testResult, setTestResult] = useState<Record<string, string>>({});

  useEffect(() => setDraft(settings), [settings]);

  async function save(next: DesktopSettings) {
    setDraft(next);
    await onSaveSettings(next);
  }

  /* Asks the server for its model list: the quickest proof that the address is right. */
  async function testServer(provider: "ollama" | "custom", baseUrl: string) {
    setTestResult((prev) => ({ ...prev, [provider]: "Asking the server…" }));
    await onSaveSettings(draft);
    try {
      const res = await kernel.llm.jsonRequest({
        provider,
        url: `${baseUrl.trim().replace(/\/+$/, "")}/models`,
        method: "GET",
        headers: {},
        body: "",
        keychainProvider: provider === "custom" ? "custom" : undefined,
      });
      if (res.status < 200 || res.status >= 300) throw new Error(`The server answered ${res.status}.`);
      const parsed = JSON.parse(res.body) as { data?: Array<{ id?: string }> };
      const names = (parsed.data ?? []).map((m) => m.id).filter(Boolean);
      setTestResult((prev) => ({
        ...prev,
        [provider]: `Connected. ${names.length} models: ${names.slice(0, 8).join(", ")}${names.length > 8 ? ", …" : ""}`,
      }));
    } catch (err) {
      const why = err instanceof Error ? err.message : String(err);
      setTestResult((prev) => ({ ...prev, [provider]: `No answer: ${why}` }));
    }
  }

  const usesOwnServer = [draft.provider, draft.judgeProvider].some((p) => p === "ollama" || p === "custom");

  return (
    <div className="space-y-5">
      <DevPresetButtons onPick={(apply) => void save(apply(draft))} />

      <ModelRow
        title="Cade runs on"
        provider={draft.provider}
        model={draft.model}
        onProvider={(provider) =>
          void save({ ...draft, provider, model: PROVIDERS.find((p) => p.id === provider)?.model ?? "" })
        }
        onModel={(model) => setDraft({ ...draft, model })}
        onCommit={() => void save(draft)}
      />
      <ModelRow
        title="Canon's judges run on"
        provider={draft.judgeProvider}
        model={draft.judgeModel}
        onProvider={(judgeProvider) =>
          void save({
            ...draft,
            judgeProvider,
            judgeModel: PROVIDERS.find((p) => p.id === judgeProvider)?.judgeModel ?? "",
          })
        }
        onModel={(judgeModel) => setDraft({ ...draft, judgeModel })}
        onCommit={() => void save(draft)}
      />

      <div className="space-y-4 border-t pt-4">
        <div className="text-[12.5px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
          Your own model servers
        </div>

        {(
          [
            ["ollama", "Ollama server address", draft.ollamaUrl, "http://127.0.0.1:11434/v1"],
            ["custom", "Custom server address (OpenAI-compatible)", draft.customUrl, "https://host.example/v1"],
          ] as const
        ).map(([provider, label, value, placeholder]) => (
          <div key={provider} className="space-y-1.5">
            <label className={LABEL}>{label}</label>
            <div className="flex gap-2.5">
              <input
                value={value}
                onChange={(e) =>
                  setDraft(
                    provider === "ollama"
                      ? { ...draft, ollamaUrl: e.target.value }
                      : { ...draft, customUrl: e.target.value },
                  )
                }
                onBlur={() => void save(draft)}
                placeholder={placeholder}
                className="desktop-input flex-1 font-mono"
              />
              <button
                type="button"
                disabled={!value.trim()}
                onClick={() => void testServer(provider, value)}
                className="desktop-btn"
              >
                Test
              </button>
            </div>
            {testResult[provider] && (
              <div className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                {testResult[provider]}
              </div>
            )}
          </div>
        ))}

        <div className="space-y-1.5">
          <label className={LABEL}>Reasoning effort (Ollama and custom servers)</label>
          <select
            value={draft.reasoningEffort}
            onChange={(e) => void save({ ...draft, reasoningEffort: e.target.value as ReasoningEffort })}
            className="desktop-input w-56"
          >
            <option value="">The model&apos;s default</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>

        {usesOwnServer && (
          <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--text-tertiary)" }}>
            The address ends in <span className="font-mono">/v1</span>. For a computer on your
            network, use its address in place of 127.0.0.1; its Ollama must listen on the network.
            Ollama takes the context window from the model itself, so choose a model tag that was
            built with the size you want. A custom server&apos;s key is optional: add it under API
            keys.
          </p>
        )}
      </div>
    </div>
  );
}
