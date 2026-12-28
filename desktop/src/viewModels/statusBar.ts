/* The bar at the bottom: the engine, the libraries, the model, and where the data is. */
import { providerLabel } from "../core/modelConfig";
import type { AppModel } from "../core/state/appModel";
import { derived, following } from "../core/state/readable";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import { LIBRARY_NAMES, librariesOf, libraryIsOn, libraryVersion } from "./libraryInfo";
import type { Navigation } from "./navigation";
import type { ViewModel } from "./viewModel";

export interface StatusBarState {
  /** The open return as the engine computed it last. */
  summary: EngineEvaluationSummary | null;
  /** The version of the library of instructions; null with no library file at all. */
  libraryVersion: string | null;
  laws: { name: string; searched: boolean }[];
  /** "anthropic/claude-haiku-5-5" */
  modelName: string;
  provider: string;
  modelReady: boolean;
  /** False in a preview with no database of its own. */
  isApp: boolean;
  dataPath: string | null;
  /** Why a key or a library could not be changed. */
  problem: string | null;
}

export interface StatusBarActions {
  openSettings(): void;
}

export function statusBar(
  { appSettings, returnList, returns, kernel }: AppModel,
  nav: Navigation,
): ViewModel<StatusBarState, StatusBarActions> {
  const openReturn = following(returnList.state, ({ open }) => returns.of(open));
  return {
    state: derived(
      [
        openReturn,
        appSettings.settings,
        appSettings.libraries,
        appSettings.connection,
        appSettings.work,
      ],
      ({ summary }, settings, status, { ready }, { notice }) => {
        const files = librariesOf(status);
        const corpus = files.find(({ library }) => library === "corpus");
        return {
          summary,
          libraryVersion:
            files.length === 0 ? null : corpus ? libraryVersion(corpus) : "not installed",
          laws: files
            .filter(({ library }) => library !== "corpus")
            .map(({ library, exists }) => ({
              name: LIBRARY_NAMES[library].short,
              searched: exists && libraryIsOn(library, settings),
            })),
          modelName: `${settings.provider}/${settings.model}`,
          provider: providerLabel(settings.provider),
          modelReady: ready,
          isApp: kernel.mode === "tauri",
          dataPath: status?.appDbPath ?? null,
          problem: notice?.failed ? notice.text : null,
        };
      },
    ),
    actions: { openSettings: () => nav.show("settings") },
  };
}
