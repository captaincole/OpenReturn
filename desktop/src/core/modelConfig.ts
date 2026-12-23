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
  needsKey: boolean;
}> = [
  {
    id: "anthropic",
    label: "Anthropic (Claude)",
    model: "claude-haiku-5-5",
    judgeModel: "claude-haiku-5-5",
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
