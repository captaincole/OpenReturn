/* The keyboard shortcuts of the window: ⌘1 to ⌘0, ⌘I, ⌘K and ⌘,. */
import { useEffect } from "react";
import type { AppFrameActions } from "../../viewModels/appFrame";
import { SHORTCUT_SECTIONS } from "../../viewModels/sections";

export function useShortcuts(actions: AppFrameActions): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      const key = event.key.toLowerCase();
      const section = SHORTCUT_SECTIONS[key];
      if (key === "k") actions.toggleQuickJump();
      else if (key === "i") actions.toggleInspector();
      else if (section) actions.goTo(section);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [actions]);
}
