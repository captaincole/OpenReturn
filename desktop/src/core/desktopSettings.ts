/* The settings of the app, one row for each. */
import type { DbAdapter, ProviderId } from "../kernel/types";
import { followReadHere } from "./readHere";

export type ReasoningEffort = "" | "low" | "medium" | "high";

export interface DesktopSettings {
  provider: ProviderId;
  model: string;
  judgeProvider: ProviderId;
  judgeModel: string;
  /** An Ollama server, on this computer or on the network. Ends in /v1. */
  ollamaUrl: string;
  /** Any other server that speaks the OpenAI chat completions API. Ends in /v1. */
  customUrl: string;
  /** Sent as `reasoning_effort` to Ollama and custom servers; "" sends nothing. */
  reasoningEffort: ReasoningEffort;
  /** Search the federal law library when a question asks for the statute. */
  lawFederalOn: boolean;
  /** Search California's law library when a question asks for the statute. */
  lawCaOn: boolean;
  /** Read documents here and send only their masked text to a model. */
  readHere: boolean;
  theme: "light" | "dark" | "system";
  /** The startup key screen was completed. */
  setupDone: boolean;
}

export const DEFAULT_DESKTOP_SETTINGS: DesktopSettings = {
  provider: "anthropic",
  model: "claude-haiku-5-5",
  judgeProvider: "anthropic",
  judgeModel: "claude-haiku-5-5",
  ollamaUrl: "http://127.0.0.1:11434/v1",
  customUrl: "",
  reasoningEffort: "",
  lawFederalOn: true,
  lawCaOn: true,
  readHere: false,
  theme: "system",
  setupDone: false,
};

export async function loadSettings(db: DbAdapter): Promise<DesktopSettings> {
  const rows = await db.query(`SELECT key, value FROM desktop_settings`);
  const saved = new Map(rows.map((row) => [String(row.key), String(row.value)]));
  const text = <K extends keyof DesktopSettings>(key: K): DesktopSettings[K] =>
    (saved.get(key) as DesktopSettings[K] | undefined) ?? DEFAULT_DESKTOP_SETTINGS[key];
  const flag = (key: "lawFederalOn" | "lawCaOn" | "readHere" | "setupDone"): boolean =>
    saved.has(key) ? saved.get(key) === "true" : DEFAULT_DESKTOP_SETTINGS[key];
  followReadHere(flag("readHere"));
  return {
    provider: text("provider"),
    model: text("model"),
    judgeProvider: text("judgeProvider"),
    judgeModel: text("judgeModel"),
    ollamaUrl: text("ollamaUrl"),
    customUrl: text("customUrl"),
    reasoningEffort: text("reasoningEffort"),
    lawFederalOn: flag("lawFederalOn"),
    lawCaOn: flag("lawCaOn"),
    readHere: flag("readHere"),
    theme: text("theme"),
    setupDone: flag("setupDone"),
  };
}

export async function saveSettings(db: DbAdapter, settings: DesktopSettings): Promise<void> {
  followReadHere(settings.readHere);
  for (const [key, value] of Object.entries(settings)) {
    await db.execute(
      `INSERT INTO desktop_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [key, String(value)],
    );
  }
}
