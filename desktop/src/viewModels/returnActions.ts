/* What a person does with a whole return, from the sidebar or from Home. */
import type { FilingRecord } from "../core/filingStore";
import type { AppModel } from "../core/state/appModel";
import type { Navigation } from "./navigation";
import { RETURN_SECTIONS, type NavSection } from "./sections";

export interface ReturnActions {
  /** Opens a return on a screen; with none named, on the screen of a return that is shown. */
  openReturn(filingId: string, section?: NavSection): void;
  createReturn(): void;
  /** The dialog that asks for the name waits for this, and shows why it failed. */
  renameReturn(filing: FilingRecord, title: string): Promise<void>;
  /** The dialog that asks for a yes waits for this, and shows why it failed. */
  deleteReturn(filing: FilingRecord): Promise<void>;
  switchUser(toDemo: boolean): void;
}

export function returnActions(model: AppModel, nav: Navigation): ReturnActions {
  const { returnList, store } = model;
  return {
    openReturn(filingId, section) {
      returnList.open(filingId);
      if (section) nav.show(section);
      else if (!RETURN_SECTIONS.includes(nav.section.get())) nav.show("overview");
    },
    createReturn() {
      void returnList.create();
      nav.show("chat");
    },
    renameReturn: (filing, title) => store.renameFiling(filing.id, title),
    deleteReturn(filing) {
      const isOpen = returnList.state.get().open?.id === filing.id;
      if (isOpen && RETURN_SECTIONS.includes(nav.section.get())) nav.show("home");
      return model.deleteReturn(filing);
    },
    switchUser(toDemo) {
      void returnList.switchUser(toDemo);
      nav.show("home");
    },
  };
}
