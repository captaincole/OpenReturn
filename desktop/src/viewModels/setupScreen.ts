/*
 * The first screen: the person gives the key of their model provider (saved in a private
 * local file or kept in memory for this session only), or the address of their own Ollama
 * server. The view keeps the key that is typed, and hands it over once.
 */
import { applyPreset, devModelPresets, type ModelPreset } from "../core/devPresets";
import { PROVIDERS } from "../core/modelConfig";
import type { AppModel } from "../core/state/appModel";
import { derived, StateCell } from "../core/state/readable";
import type { ProviderId } from "../kernel/types";
import type { ViewModel } from "./viewModel";

export type KeyStorageMode = "file" | "session";

export interface SetupChoice {
  id: ProviderId;
  label: string;
  hint: string;
  needsKey: boolean;
  /** Environment variable name for passing this provider's key at launch without saving it on disk. */
  envVar: string;
}

export interface SetupScreenState {
  choices: SetupChoice[];
  picked: SetupChoice;
  storage: KeyStorageMode;
  model: string;
  ollamaUrl: string;
  presets: ModelPreset[];
  saving: boolean;
  problem: string | null;
}

export interface SetupScreenActions {
  pick(provider: ProviderId): void;
  pickStorage(mode: KeyStorageMode): void;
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
    envVar: "GOOGLE_GENERATIVE_AI_API_KEY",
  },
  {
    id: "anthropic",
    label: "Anthropic",
    hint: "An API key from console.anthropic.com (starts with sk-ant-).",
    needsKey: true,
    envVar: "ANTHROPIC_API_KEY",
  },
  {
    id: "openai",
    label: "OpenAI",
    hint: "An API key from platform.openai.com (starts with sk-).",
    needsKey: true,
    envVar: "OPENAI_API_KEY",
  },
  {
    id: "ollama",
    label: "Ollama",
    hint: "A model on your own computer or network. No key is needed.",
    needsKey: false,
    envVar: "",
  },
];

interface Typed {
  provider: ProviderId;
  storage: KeyStorageMode;
  model: string;
  ollamaUrl: string;
  /** What is missing. */
  missing: string | null;
}

const defaultsOf = (provider: ProviderId) => PROVIDERS.find((one) => one.id === provider);
const choiceOf = (provider: ProviderId) =>
  CHOICES.find((choice) => choice.id === provider) ?? CHOICES[0];

function buildSetupSubmission(typed: Typed, apiKey: string) {
  const { provider, storage, model, ollamaUrl } = typed;
  const { needsKey } = choiceOf(provider);
  const key = apiKey.trim();
  const name = model.trim();
  if (needsKey && !key) return { error: "Enter the API key." as const };
  if (!name) return { error: "Enter the model name." as const };
  const judgeModel = needsKey ? (defaultsOf(provider)?.judgeModel ?? name) : name;
  return {
    change: {
      provider,
      model: name,
      judgeProvider: provider,
      judgeModel,
      ollamaUrl: ollamaUrl.trim(),
    },
    key: needsKey ? key : null,
    persistKey: storage === "file",
  };
}

export function setupScreen({
  appSettings,
}: AppModel): ViewModel<SetupScreenState, SetupScreenActions> {
  const saved = appSettings.settings.get();
  const first = choiceOf(saved.provider).id;
  const typed = new StateCell<Typed>({
    provider: first,
    storage: "file",
    model: defaultsOf(first)?.model ?? "",
    ollamaUrl: saved.ollamaUrl,
    missing: null,
  });
  const write = (change: Partial<Typed>) =>
    typed.update((now) => ({ ...now, missing: null, ...change }));

  function finish(apiKey: string) {
    const result = buildSetupSubmission(typed.get(), apiKey);
    if ("error" in result) return write({ missing: result.error });
    write({});
    void appSettings.setUp(result.change, result.key, { persistKey: result.persistKey });
  }

  return {
    state: derived([typed, appSettings.work], (now, { settingUp, notice }) => ({
      choices: CHOICES,
      picked: choiceOf(now.provider),
      storage: now.storage,
      model: now.model,
      ollamaUrl: now.ollamaUrl,
      presets: devModelPresets(),
      saving: settingUp,
      problem: now.missing ?? (notice?.failed ? notice.text : null),
    })),
    actions: {
      pick: (provider) => write({ provider, model: defaultsOf(provider)?.model ?? "" }),
      pickStorage: (storage) => write({ storage }),
      writeModel: (model) => write({ model }),
      writeAddress: (ollamaUrl) => write({ ollamaUrl }),
      pickPreset: (preset) =>
        void appSettings.setUp(applyPreset(appSettings.settings.get(), preset), null),
      finish,
      skip: () => void appSettings.setUp({}, null),
    },
  };
}
