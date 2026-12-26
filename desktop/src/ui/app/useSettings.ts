/* The saved settings, and the light or dark theme that they lead to. */
import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_DESKTOP_SETTINGS,
  type DesktopSettings,
  type FilingStore,
} from "../../core/filingStore";

export type SettingsState = ReturnType<typeof useSettings>;

export function useSettings(store: FilingStore) {
  const [settings, setSettings] = useState<DesktopSettings>(DEFAULT_DESKTOP_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("dark");

  /* Apply Light / Dark / System theme and track OS appearance changes live */
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const next: "light" | "dark" =
        settings.theme === "system" ? (mq.matches ? "dark" : "light") : settings.theme;
      setResolvedTheme(next);
      document.documentElement.setAttribute("data-theme", next);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [settings.theme]);

  const showLoadedSettings = useCallback((loaded: DesktopSettings) => {
    setSettings(loaded);
    setSettingsLoaded(true);
  }, []);

  async function saveSettings(next: DesktopSettings) {
    setSettings(next);
    await store.saveSettings(next);
  }

  async function toggleLightDark() {
    const nextTheme: "light" | "dark" = resolvedTheme === "dark" ? "light" : "dark";
    await saveSettings({ ...settings, theme: nextTheme });
  }

  return {
    settings,
    settingsLoaded,
    showLoadedSettings,
    saveSettings,
    resolvedTheme,
    toggleLightDark,
  };
}
