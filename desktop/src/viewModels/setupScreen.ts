/*
 * The first screen: the person gives the key of their model provider, or the address of their
 * own Ollama server. The view keeps the key that is typed, and hands it over once.
 */
import { applyPreset, devModelPresets, type ModelPreset } from "../core/devPresets";
import { PROVIDERS } from "../core/modelConfig";
import type { AppModel } from "../core/state/appModel";
import { derived, StateCell } from "../core/state/readable";
import type { ProviderId } from "../kernel/types";
import type { ViewModel } from "./viewModel";

export interface SetupChoice {
  id: ProviderId;
  label: string;
  hint: string;
  needsKey: boolean;
}

export interface SetupScreenState {
  choices: SetupChoice[];
  picked: SetupChoice;
  model: string;
  ollamaUrl: string;
  presets: ModelPreset[];
  saving: boolean;
  problem: string | null;
}

export interface SetupScreenActions {
  pick(provider: ProviderId): void;
  writeModel(model: string): void;
  writeAddress(address: string): void;
  pickPreset(preset: ModelPreset): void;
  finish(apiKey: string): void;
  skip(): void;
}

const CHOICES: SetupChoice[] = [
  {
    id: "google",
    label: "Google (Gemini)",
    hint: "An API key from aistudio.google.com.",
    needsKey: true,
  },
  {
    id: "anthropic",
    label: "Anthropic",
    hint: "An API key from console.anthropic.com (starts with sk-ant-).",
    needsKey: true,
  },
  {
    id: "openai",
    label: "OpenAI",
    hint: "An API key from platform.openai.com (starts with sk-).",
    needsKey: true,
  },
  {
    id: "ollama",
    label: "Ollama",
    hint: "A model on your own computer or network. No key is needed.",
    needsKey: false,
  },
];

interface Typed {
  provider: ProviderId;
  model: string;
  ollamaUrl: string;
  /** What is missing. */
  missing: string | null;
}

const defaultsOf = (provider: ProviderId) => PROVIDERS.find((one) => one.id === provider);
const choiceOf = (provider: ProviderId) =>
  CHOICES.find((choice) => choice.id === provider) ?? CHOICES[0];

export function setupScreen({
  appSettings,
}: AppModel): ViewModel<SetupScreenState, SetupScreenActions> {
  const saved = appSettings.settings.get();
  const first = choiceOf(saved.provider).id;
  const typed = new StateCell<Typed>({
    provider: first,
    model: defaultsOf(first)?.model ?? "",
    ollamaUrl: saved.ollamaUrl,
    missing: null,
  });
  const write = (change: Partial<Typed>) =>
    typed.update((now) => ({ ...now, missing: null, ...change }));

  function finish(apiKey: string) {
    const { provider, model, ollamaUrl } = typed.get();
    const { needsKey } = choiceOf(provider);
    const key = apiKey.trim();
    const name = model.trim();
    if (needsKey && !key) return write({ missing: "Enter the API key." });
    if (!name) return write({ missing: "Enter the model name." });
    write({});
    const judgeModel = needsKey ? (defaultsOf(provider)?.judgeModel ?? name) : name;
    const change = { provider, model: name, judgeProvider: provider, judgeModel };
    void appSettings.setUp({ ...change, ollamaUrl: ollamaUrl.trim() }, needsKey ? key : null);
  }

  return {
    state: derived([typed, appSettings.work], (now, { settingUp, notice }) => ({
      choices: CHOICES,
      picked: choiceOf(now.provider),
      model: now.model,
      ollamaUrl: now.ollamaUrl,
      presets: devModelPresets(),
      saving: settingUp,
      problem: now.missing ?? (notice?.failed ? notice.text : null),
    })),
    actions: {
      pick: (provider) => write({ provider, model: defaultsOf(provider)?.model ?? "" }),
      writeModel: (model) => write({ model }),
      writeAddress: (ollamaUrl) => write({ ollamaUrl }),
      pickPreset: (preset) =>
        void appSettings.setUp(applyPreset(appSettings.settings.get(), preset), null),
      finish,
      skip: () => void appSettings.setUp({}, null),
    },
  };
}
