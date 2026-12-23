/*
 * Model presets for a development run. They come from VITE_DEV_MODEL_PRESETS in
 * desktop/.env.development.local (gitignored; Vite never loads it for a build), so a person's own servers never enter the
 * repository. A built app has none. See desktop/.env.example for the shape.
 */
import type { ProviderId } from "../kernel/types";
import type { DesktopSettings, ReasoningEffort } from "./filingStore";

export interface ModelPreset {
  label: string;
  provider: ProviderId;
  /** The server address, for an Ollama or a custom provider. */
  url?: string;
  model: string;
  judgeModel?: string;
  reasoningEffort?: ReasoningEffort;
}

export function devModelPresets(): ModelPreset[] {
  if (!import.meta.env.DEV) return [];
  const raw: unknown = import.meta.env.VITE_DEV_MODEL_PRESETS;
  if (typeof raw !== "string" || raw.trim() === "") return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (preset): preset is ModelPreset =>
        typeof preset?.label === "string" &&
        typeof preset?.provider === "string" &&
        typeof preset?.model === "string",
    );
  } catch {
    return [];
  }
}

export function applyPreset(settings: DesktopSettings, preset: ModelPreset): DesktopSettings {
  return {
    ...settings,
    provider: preset.provider,
    model: preset.model,
    judgeProvider: preset.provider,
    judgeModel: preset.judgeModel ?? preset.model,
    ollamaUrl: preset.provider === "ollama" && preset.url ? preset.url : settings.ollamaUrl,
    customUrl: preset.provider === "custom" && preset.url ? preset.url : settings.customUrl,
    reasoningEffort: preset.reasoningEffort ?? settings.reasoningEffort,
  };
}
