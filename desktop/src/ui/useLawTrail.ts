/* The way through the law reader: each page opened from the last, and the screen it began on. */
import { useState } from "react";
import type { LawPlace } from "../canonHost/lawReader";
import type { NavSection } from "./App";

export interface LawTrail {
  place: LawPlace | null;
  backLabel: string;
  go: (place: LawPlace) => void;
  back: () => void;
  /** Opens a citation from another screen; Back returns to that screen. */
  openFrom: (from: NavSection, citation: string) => void;
}

const BACK_TO: Partial<Record<NavSection, string>> = {
  ask: "Back to the question",
  ledger: "Back to the decision",
};

export function useLawTrail(openScreen: (section: NavSection) => void): LawTrail {
  const [trail, setTrail] = useState<LawPlace[]>([]);
  const [from, setFrom] = useState<NavSection | null>(null);
  const first = trail.length <= 1;
  return {
    place: trail.at(-1) ?? null,
    backLabel: first ? ((from && BACK_TO[from]) ?? "All documents") : "Back",
    go: (place) => setTrail((before) => [...before, place]),
    back: () => {
      setTrail((before) => before.slice(0, -1));
      if (!first || !from) return;
      setFrom(null);
      openScreen(from);
    },
    openFrom: (screen, citation) => {
      setFrom(screen);
      setTrail([{ kind: "section", citation }]);
      openScreen("library");
    },
  };
}
