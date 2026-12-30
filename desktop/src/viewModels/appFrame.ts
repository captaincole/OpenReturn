/* The frame around the screens: which one shows, for which return, and the panels at its sides. */
import type { ShelfProfile } from "../core/documentShelf";
import type { FilingRecord } from "../core/filingStore";
import type { AppModel } from "../core/state/appModel";
import { derived } from "../core/state/readable";
import type { Start } from "../core/state/startup";
import type { Navigation } from "./navigation";
import { INSPECTOR_SECTIONS, type NavSection } from "./sections";
import type { ViewModel } from "./viewModel";

export interface AppFrameState {
  /** The app reads its data; it could not; it asks for a model the first time; or it is open. */
  phase: "opening" | "failed" | "setup" | "open";
  /** Why the app could not open its database. */
  problem: string | null;
  section: NavSection;
  /** The return whose screens show. */
  filing: FilingRecord | null;
  /** Whose documents are in view. */
  profile: ShelfProfile;
  inspectorShown: boolean;
  quickJumpOpen: boolean;
}

export interface AppFrameActions {
  start(): void;
  goTo(section: NavSection): void;
  openSummary(): void;
  toggleInspector(): void;
  toggleQuickJump(): void;
}

export function appFrame(
  { appSettings, returnList }: AppModel,
  nav: Navigation,
  start: Start,
): ViewModel<AppFrameState, AppFrameActions> {
  const phase = derived(
    [start.state, appSettings.settings],
    ({ ready, problem }, { setupDone }) => {
      if (problem !== null) return "failed" as const;
      if (!ready) return "opening" as const;
      return setupDone ? ("open" as const) : ("setup" as const);
    },
  );
  return {
    state: derived(
      [phase, start.state, nav.section, returnList.state, nav.inspectorOpen, nav.quickJumpOpen],
      (now, { problem }, section, { open, profile }, inspectorOpen, quickJumpOpen) => ({
        phase: now,
        problem,
        section,
        filing: open,
        profile,
        inspectorShown: inspectorOpen && INSPECTOR_SECTIONS.includes(section),
        quickJumpOpen,
      }),
    ),
    actions: {
      start: () => start.run(),
      goTo: nav.goTo,
      openSummary: () => nav.show("overview"),
      toggleInspector: () => nav.inspectorOpen.update((isOpen) => !isOpen),
      toggleQuickJump: () => nav.quickJumpOpen.update((isOpen) => !isOpen),
    },
  };
}
