/* Home: every return of the user in view with its numbers, last year, and the documents. */
import type { FilingRecord } from "../core/filingStore";
import { lastYearPicture, pictureOfShelf, type TaxPictureData } from "../core/lastYearPicture";
import type { AppModel } from "../core/state/appModel";
import { derived, following, together } from "../core/state/readable";
import type { ReturnState } from "../core/state/returnStates";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import { firstNameOn } from "./firstName";
import type { Navigation } from "./navigation";
import { returnActions, type ReturnActions } from "./returnActions";
import type { NavSection } from "./sections";
import type { ViewModel } from "./viewModel";

export interface HomeReturn {
  filing: FilingRecord;
  /** Null while the engine computes it. */
  summary: EngineEvaluationSummary | null;
}

export interface HomeScreenState {
  firstName: string | null;
  demoMode: boolean;
  returns: HomeReturn[];
  /** Last year's return as charts; null until a document or a return has last year's facts. */
  lastYearPicture: TaxPictureData | null;
  /** What a return says of last year, when there are no charts. */
  lastYear: EngineEvaluationSummary["priorYear"]["headline"] | null;
  documentCount: number;
  modelReady: boolean;
}

export interface HomeScreenActions extends Omit<ReturnActions, "renameReturn" | "deleteReturn"> {
  show(section: NavSection): void;
}

const pictureOfReturns = (states: ReturnState[]) =>
  states.map(({ facts }) => lastYearPicture(facts)).find((picture) => picture !== null) ?? null;

export function homeScreen(
  model: AppModel,
  nav: Navigation,
): ViewModel<HomeScreenState, HomeScreenActions> {
  const { returnList, homeReturns, shelves, connection } = model;
  const states = following(returnList.state, ({ inView }) =>
    together(inView.map((filing) => homeReturns.of(filing))),
  );
  const shelf = following(returnList.state, ({ profile }) => shelves.of(profile));
  const picture = derived(
    [shelf, states],
    ({ readings }, saved) => pictureOfShelf(readings) ?? pictureOfReturns(saved),
  );

  const state = derived(
    [returnList.state, states, shelf, picture, connection],
    ({ inView, open, demoMode }, saved, { documents }, drawn, { ready }): HomeScreenState => {
      const returns = inView.map((filing, at) => ({ filing, summary: saved[at].summary }));
      const openFacts = saved[inView.findIndex((filing) => filing.id === open?.id)]?.facts ?? [];
      const lastYear = returns.find(({ summary }) => summary?.priorYear.hasPriorYearReturn);
      return {
        firstName: demoMode ? "Alex" : firstNameOn(openFacts),
        demoMode,
        returns,
        lastYearPicture: drawn,
        lastYear: lastYear?.summary?.priorYear.headline ?? null,
        documentCount: documents.length,
        modelReady: ready,
      };
    },
  );
  const { openReturn, createReturn, switchUser } = returnActions(model, nav);
  return { state, actions: { openReturn, createReturn, switchUser, show: nav.show } };
}
