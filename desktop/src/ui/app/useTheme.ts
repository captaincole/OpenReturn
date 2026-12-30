/* The light or dark look of the window. "System" follows the computer, also when it changes. */
import { useEffect, useState } from "react";
import type { AppModel } from "../../core/state/appModel";
import { useReadable } from "../useViewModel";

export type ResolvedTheme = "light" | "dark";

export function useTheme({ appSettings }: AppModel) {
  const { theme } = useReadable(appSettings.settings);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("dark");

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const next = theme === "system" ? (media.matches ? "dark" : "light") : theme;
      setResolvedTheme(next);
      document.documentElement.setAttribute("data-theme", next);
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  const toggleTheme = () =>
    void appSettings.save({ theme: resolvedTheme === "dark" ? "light" : "dark" });
  return { resolvedTheme, toggleTheme };
}
