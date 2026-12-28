/*
 * Where the person is: the screen, and what is open or selected on it. It lives as long as the
 * window, so a screen that opens again finds its place.
 */
import type { LawPlace } from "../canonHost/lawReader";
import { derived, StateCell, type Readable } from "../core/state/readable";
import type { CorpusLibrary } from "../kernel/types";
import type { NavSection } from "./sections";

export type LedgerTab =
  "facts" | "decisions" | "priorYear" | "questions" | "documents" | "activity";

/** The tabs of the Reference Library: how the forms connect, or the documents of one library. */
export type LibraryTab = CorpusLibrary | "graph";

/** The way through the law reader: each page opened from the last, and where it began. */
interface LawTrail {
  places: LawPlace[];
  from: NavSection | null;
}

export interface LawPosition {
  place: LawPlace | null;
  backLabel: string;
}

const NO_TRAIL: LawTrail = { places: [], from: null };
const BACK_TO: Partial<Record<NavSection, string>> = {
  ask: "Back to the question",
  ledger: "Back to the decision",
};

export type Navigation = ReturnType<typeof createNavigation>;

export function createNavigation() {
  const section = new StateCell<NavSection>("home");
  const openEval = new StateCell<string | null>(null);
  const trail = new StateCell<LawTrail>(NO_TRAIL);
  const libraryTab = new StateCell<LibraryTab>("graph");

  const law: Readable<LawPosition> = derived([trail], ({ places, from }) => ({
    place: places.at(-1) ?? null,
    backLabel: places.length > 1 ? "Back" : ((from && BACK_TO[from]) ?? "All documents"),
  }));

  return {
    section: section as Readable<NavSection>,
    ledgerTab: new StateCell<LedgerTab>("facts"),
    /** The open question of Ask the Tax Code. */
    askThread: new StateCell<string | null>(null),
    openEval,
    libraryTab,
    selectedForm: new StateCell("form-1040"),
    selectedDecision: new StateCell<string | null>(null),
    /** The person wants the panel on the right; only some screens have one. */
    inspectorOpen: new StateCell(true),
    quickJumpOpen: new StateCell(false),
    law,

    /** Shows a screen as it is. */
    show: section.set,
    /**
     * Leads to the start of a screen, as the sidebar, a shortcut or Quick Jump does: to the list
     * of the evals, and to the form graph and not a law section opened from an answer.
     */
    goTo(next: NavSection): void {
      openEval.set(null);
      libraryTab.set("graph");
      trail.set(NO_TRAIL);
      section.set(next);
    },
    /** Opens a citation from another screen; Back returns to that screen. */
    openLaw(from: NavSection, citation: string): void {
      trail.set({ from, places: [{ kind: "section", citation }] });
      section.set("library");
    },
    goToLaw(place: LawPlace): void {
      trail.update((now) => ({ ...now, places: [...now.places, place] }));
    },
    backFromLaw(): void {
      const { places, from } = trail.get();
      const first = places.length <= 1;
      trail.set({ places: places.slice(0, -1), from: first ? null : from });
      if (first && from) section.set(from);
    },
    leaveLaw: () => trail.set(NO_TRAIL),
  };
}
