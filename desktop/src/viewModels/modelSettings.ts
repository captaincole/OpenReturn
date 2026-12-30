/*
 * Which model Cade and Canon use, and where it runs. What a person types is saved when they
 * leave the field; what they pick is saved at once. A key passes through and is kept nowhere.
 */
import type { DesktopSettings, ReasoningEffort } from "../core/desktopSettings";
import { applyPreset, devModelPresets, type ModelPreset } from "../core/devPresets";
import { PROVIDERS } from "../core/modelConfig";
import type { AppModel } from "../core/state/appModel";
import type { KeySources, OwnServer } from "../core/state/appSettings";
import { derived, StateCell } from "../core/state/readable";
import type { ProviderId } from "../kernel/types";
import type { ViewModel } from "./viewModel";

export type { OwnServer };

export interface ProviderChoice {
  id: ProviderId;
  label: string;
}

export interface ModelSettingsState {
  /** The settings with what is typed and not saved yet. */
  settings: DesktopSettings;
  providers: ProviderChoice[];
  presets: ModelPreset[];
  keys: KeySources;
  /** What the server at each address answered when it was tested. */
  serverAnswers: Readonly<Record<string, string>>;
  /** One of the models runs on a server of the person's own. */
  usesOwnServer: boolean;
}

export interface ModelSettingsActions {
  pickPreset(preset: ModelPreset): void;
  pickProvider(agent: "cade" | "canon", provider: ProviderId): void;
  writeModel(agent: "cade" | "canon", model: string): void;
  writeAddress(server: OwnServer, address: string): void;
  /** Saves what is typed. */
  commit(): void;
  think(effort: ReasoningEffort): void;
  test(server: OwnServer): void;
  saveKey(provider: ProviderId, apiKey: string, options?: { persist?: boolean }): void;
  removeKey(provider: ProviderId): void;
}

type Typed = Partial<DesktopSettings>;

const isOwnServer = (provider: ProviderId) => provider === "ollama" || provider === "custom";
const defaultsOf = (provider: ProviderId) => PROVIDERS.find((one) => one.id === provider);

export function modelSettings({
  appSettings,
}: AppModel): ViewModel<ModelSettingsState, ModelSettingsActions> {
  const typed = new StateCell<Typed>({});
  const state = derived(
    [appSettings.settings, typed, appSettings.keys, appSettings.work],
    (saved, unsaved, keys, { serverAnswers }): ModelSettingsState => {
      const settings = { ...saved, ...unsaved };
      return {
        settings,
        providers: PROVIDERS,
        presets: devModelPresets(),
        keys,
        serverAnswers,
        usesOwnServer: [settings.provider, settings.judgeProvider].some(isOwnServer),
      };
    },
  );
  const write = (change: Typed) => typed.update((unsaved) => ({ ...unsaved, ...change }));
  function save(change: Typed) {
    const all = { ...typed.get(), ...change };
    typed.set({});
    if (Object.keys(all).length > 0) void appSettings.save(all);
  }

  return {
    state,
    actions: {
      pickPreset: (preset) => save(applyPreset(state.get().settings, preset)),
      /* A new provider starts with the model that suits it. */
      pickProvider(agent, provider) {
        const { model = "", judgeModel = "" } = defaultsOf(provider) ?? {};
        save(agent === "cade" ? { provider, model } : { judgeProvider: provider, judgeModel });
      },
      writeModel: (agent, name) => write(agent === "cade" ? { model: name } : { judgeModel: name }),
      writeAddress: (server, address) =>
        write(server === "ollama" ? { ollamaUrl: address } : { customUrl: address }),
      commit: () => save({}),
      think: (reasoningEffort) => save({ reasoningEffort }),
      test(server) {
        const { ollamaUrl, customUrl } = state.get().settings;
        save({});
        void appSettings.testServer(server, server === "ollama" ? ollamaUrl : customUrl);
      },
      saveKey(provider, apiKey, options) {
        if (apiKey.trim()) void appSettings.setKey(provider, apiKey.trim(), options);
      },
      removeKey: (provider) => void appSettings.removeKey(provider),
    },
  };
}
