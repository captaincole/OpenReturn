/* The sidebar: the screens of the app, the returns of the user in view, and who that is. */
import type { FilingRecord } from "../core/filingStore";
import type { AppModel } from "../core/state/appModel";
import { derived, following } from "../core/state/readable";
import { firstNameOn } from "./firstName";
import type { Navigation } from "./navigation";
import { returnActions, type ReturnActions } from "./returnActions";
import type { NavSection } from "./sections";
import type { ViewModel } from "./viewModel";

export interface SidebarState {
  section: NavSection;
  returns: FilingRecord[];
  openId: string | null;
  demoMode: boolean;
  userName: string;
}

export interface SidebarActions extends ReturnActions {
  goTo(section: NavSection): void;
}

export function sidebar(model: AppModel, nav: Navigation): ViewModel<SidebarState, SidebarActions> {
  const { returnList, returns } = model;
  const openReturn = following(returnList.state, ({ open }) => returns.of(open));
  return {
    state: derived(
      [nav.section, returnList.state, openReturn],
      (section, { inView, open, demoMode }, { facts }) => ({
        section,
        returns: inView,
        openId: open?.id ?? null,
        demoMode,
        userName: demoMode ? "Alex Morales" : (firstNameOn(facts) ?? "You"),
      }),
    ),
    actions: { ...returnActions(model, nav), goTo: nav.goTo },
  };
}
