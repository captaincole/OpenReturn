/* The inspector and Quick Jump, open or closed, and the keyboard shortcuts of the window. */
import { useEffect, useState } from "react";
import { SHORTCUT_SECTIONS, type NavSection } from "../../viewModels/sections";

export type WindowPanes = ReturnType<typeof useWindowPanes>;

export function useWindowPanes(goTo: (section: NavSection) => void) {
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);

  /* Global keyboard shortcuts (⌘1-8, ⌘I, ⌘K, ⌘,) */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((previous) => !previous);
      } else if (event.key.toLowerCase() === "i") {
        event.preventDefault();
        setInspectorOpen((previous) => !previous);
      } else if (SHORTCUT_SECTIONS[event.key]) {
        event.preventDefault();
        goTo(SHORTCUT_SECTIONS[event.key]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goTo]);

  return {
    inspectorOpen,
    toggleInspector: () => setInspectorOpen((previous) => !previous),
    paletteOpen,
    setPaletteOpen,
  };
}
