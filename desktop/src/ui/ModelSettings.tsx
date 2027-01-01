/*
 * Which model Cade and the Canon judges use, and where it runs: a provider with
 * a key, an Ollama server (this computer or the network), or any server that
 * speaks the OpenAI chat completions API.
 */
import type { ModelPreset } from "../core/devPresets";
import type { AppModel } from "../core/state/appModel";
import type { ProviderId } from "../kernel/types";
import { modelSettings, type OwnServer } from "../viewModels/modelSettings";
import { AddressField } from "./modelSettings/AddressField";
import { KeyField } from "./modelSettings/KeyField";
import { ModelBlock } from "./modelSettings/ModelBlock";
import { ThinkingField } from "./modelSettings/ThinkingField";
import { useViewModel } from "./useViewModel";

export function DevPresetButtons(props: {
  presets: ModelPreset[];
  onPick: (preset: ModelPreset) => void;
}) {
  const { presets } = props;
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
            onClick={() => props.onPick(preset)}
            className="desktop-btn h-8 px-3 text-[12.5px]"
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ModelSettings({ model }: { model: AppModel }) {
  const [state, actions] = useViewModel(() => modelSettings(model));
  const { settings, providers, keys, serverAnswers } = state;

  function addressField(server: OwnServer) {
    const address = server === "ollama" ? settings.ollamaUrl : settings.customUrl;
    return (
      <AddressField
        provider={server}
        value={address}
        result={serverAnswers[address]}
        onChange={(next) => actions.writeAddress(server, next)}
        onCommit={actions.commit}
        onTest={() => actions.test(server)}
      />
    );
  }

  function keyField(provider: ProviderId, optional: boolean) {
    return (
      <KeyField
        key={provider}
        source={keys[provider] ?? "none"}
        optional={optional}
        onSave={(apiKey, options) => actions.saveKey(provider, apiKey, options)}
        onRemove={() => actions.removeKey(provider)}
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

  return (
    <div className="space-y-4">
      <DevPresetButtons presets={state.presets} onPick={actions.pickPreset} />

      <ModelBlock
        title="Cade"
        what="The model you talk to about a return."
        providers={providers}
        provider={settings.provider}
        model={settings.model}
        sharedWith={null}
        onProvider={(provider) => actions.pickProvider("cade", provider)}
        onModel={(name) => actions.writeModel("cade", name)}
        onCommit={actions.commit}
        connection={connectionOf(settings.provider)}
      />
      <ModelBlock
        title="Canon"
        what="The model that answers tax questions and checks Cade's decisions. A smaller model is enough."
        providers={providers}
        provider={settings.judgeProvider}
        model={settings.judgeModel}
        sharedWith={settings.judgeProvider === settings.provider ? "Cade" : null}
        onProvider={(provider) => actions.pickProvider("canon", provider)}
        onModel={(name) => actions.writeModel("canon", name)}
        onCommit={actions.commit}
        connection={connectionOf(settings.judgeProvider)}
      />

      {state.usesOwnServer && (
        <ThinkingField value={settings.reasoningEffort} onChange={actions.think} />
      )}
    </div>
  );
}
