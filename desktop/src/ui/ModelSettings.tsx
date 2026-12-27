/*
 * Which model Cade and the Canon judges use, and where it runs: a provider with
 * a key, an Ollama server (this computer or the network), or any server that
 * speaks the OpenAI chat completions API.
 */
import { useEffect, useState } from "react";
import { applyPreset, devModelPresets } from "../core/devPresets";
import type { DesktopSettings } from "../core/filingStore";
import { PROVIDERS } from "../core/modelConfig";
import type { DesktopKernel, ProviderId } from "../kernel/types";
import { AddressField } from "./modelSettings/AddressField";
import { KeyField } from "./modelSettings/KeyField";
import { ModelBlock } from "./modelSettings/ModelBlock";
import { ThinkingField } from "./modelSettings/ThinkingField";
import { useKeySources } from "./modelSettings/useKeySources";
import { useServerTest, type OwnServer } from "./modelSettings/useServerTest";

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

/** A new provider starts with the model that suits it. */
function withCadeProvider(settings: DesktopSettings, provider: ProviderId): DesktopSettings {
  return {
    ...settings,
    provider,
    model: PROVIDERS.find((item) => item.id === provider)?.model ?? "",
  };
}

function withCanonProvider(settings: DesktopSettings, judgeProvider: ProviderId): DesktopSettings {
  return {
    ...settings,
    judgeProvider,
    judgeModel: PROVIDERS.find((provider) => provider.id === judgeProvider)?.judgeModel ?? "",
  };
}

export function ModelSettings(props: {
  kernel: DesktopKernel;
  settings: DesktopSettings;
  onSaveSettings: (next: DesktopSettings) => Promise<void>;
  onKeysChanged?: () => void;
}) {
  const { kernel, settings, onSaveSettings } = props;
  const [draft, setDraft] = useState(settings);

  useEffect(() => setDraft(settings), [settings]);

  const { hasKey, refreshKeys } = useKeySources(kernel);
  const { testResult, testServer } = useServerTest(kernel, () => onSaveSettings(draft));

  async function save(next: DesktopSettings) {
    setDraft(next);
    await onSaveSettings(next);
  }

  async function keysChanged() {
    await refreshKeys();
    props.onKeysChanged?.();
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
        onProvider={(provider) => void save(withCadeProvider(draft, provider))}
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
        onProvider={(judgeProvider) => void save(withCanonProvider(draft, judgeProvider))}
        onModel={(judgeModel) => setDraft({ ...draft, judgeModel })}
        onCommit={() => void save(draft)}
        connection={connectionOf(draft.judgeProvider)}
      />

      {usesOwnServer && (
        <ThinkingField
          value={draft.reasoningEffort}
          onChange={(reasoningEffort) => void save({ ...draft, reasoningEffort })}
        />
      )}
    </div>
  );
}
