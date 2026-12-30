/*
 * The model each agent talks to, from the saved settings. One place decides the
 * server address and the reasoning effort of a provider, so the chat, the judges
 * and the status bar agree.
 */
import type { ProviderId } from "../kernel/types";
import type { DesktopSettings } from "./filingStore";
import type { ModelConfig } from "./llm";

export const PROVIDERS: Array<{
  id: ProviderId;
  label: string;
  model: string;
  judgeModel: string;
  /** Others that a person can pick with the same key. */
  otherModels?: string[];
  needsKey: boolean;
}> = [
  {
    id: "google",
    label: "Google (Gemini)",
    model: "gemini-helium",
    judgeModel: "gemini-helium",
    otherModels: ["gemini-4-neon", "gemini-4-carbon"],
    needsKey: true,
  },
  {
    id: "anthropic",
    label: "Anthropic (Claude)",
    model: "claude-haiku-5-5",
    judgeModel: "claude-haiku-5-5",
    otherModels: ["claude-sonnet-5-5", "claude-opus-5-5"],
    needsKey: true,
  },
  { id: "openai", label: "OpenAI", model: "gpt-4.1", judgeModel: "gpt-4.1-mini", needsKey: true },
  {
    id: "ollama",
    label: "Ollama (your own computer or network)",
    model: "qwen4",
    judgeModel: "qwen4",
    needsKey: false,
  },
  {
    id: "custom",
    label: "Custom server (OpenAI-compatible)",
    model: "",
    judgeModel: "",
    needsKey: false,
  },
];

export function providerLabel(provider: ProviderId): string {
  return PROVIDERS.find((item) => item.id === provider)?.label ?? provider;
}

function baseUrlOf(settings: DesktopSettings, provider: ProviderId): string | undefined {
  if (provider === "ollama") return settings.ollamaUrl;
  if (provider === "custom") return settings.customUrl || undefined;
  return undefined;
}

function modelConfig(settings: DesktopSettings, provider: ProviderId, model: string): ModelConfig {
  const takesEffort = provider === "ollama" || provider === "custom";
  return {
    provider,
    model,
    baseUrl: baseUrlOf(settings, provider),
    reasoningEffort: takesEffort && settings.reasoningEffort ? settings.reasoningEffort : undefined,
  };
}

export function cadeModelOf(settings: DesktopSettings): ModelConfig {
  return modelConfig(settings, settings.provider, settings.model);
}

export function judgeModelOf(settings: DesktopSettings): ModelConfig {
  return modelConfig(settings, settings.judgeProvider, settings.judgeModel);
}

/** "anthropic/claude-haiku-5-5" */
export const modelName = ({ provider, model }: ModelConfig) => `${provider}/${model}`;

const isNumber = (word: string) => word !== "" && Number.isFinite(Number(word));

/* "4-5" in a name is a version: "4.5". */
const joinVersion = (words: string[]) =>
  words.reduce(
    (name, word, index) =>
      `${name}${index > 0 && isNumber(word) && isNumber(words[index - 1]) ? "." : " "}${word}`,
  );

/** A model as a person says it: "Claude Haiku 5.5", "Qwen4 35b-a3b-128k". */
export function modelTitle(name: string): string {
  const [model, size = ""] = name.slice(name.indexOf("/") + 1).split(":");
  const title = joinVersion(model.split("-")).trim();
  const words = title.split(" ").map((word) => word.charAt(0).toUpperCase() + word.slice(1));
  return [...words, size].join(" ").trim();
}

/**
 * The models that can answer now: those of Cade and of Canon first, then the ones that a key
 * of this computer opens. A server of the person's own is there when Cade or Canon uses it.
 */
export function connectedModelsOf(
  settings: DesktopSettings,
  canUse: (provider: ProviderId) => boolean,
): ModelConfig[] {
  const inUse = [cadeModelOf(settings), judgeModelOf(settings)];
  const byKey = PROVIDERS.filter(({ needsKey }) => needsKey).flatMap(
    ({ id, model, judgeModel, otherModels = [] }) =>
      [model, judgeModel, ...otherModels].map((name) => modelConfig(settings, id, name)),
  );
  const usable = [...inUse, ...byKey].filter(({ provider, model }) => model && canUse(provider));
  return [...new Map(usable.map((config) => [modelName(config), config])).values()];
}
