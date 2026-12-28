/* The library files: what each holds, and whether Canon searches it. */
import type { AppModel } from "../core/state/appModel";
import { derived } from "../core/state/readable";
import type { CorpusLibrary, LibraryStatus } from "../kernel/types";
import {
  LIBRARY_NAMES,
  latestRelease,
  librariesOf,
  libraryIsOn,
  librarySwitch,
  libraryVersion,
} from "./libraryInfo";
import type { ViewModel } from "./viewModel";

export interface LibraryFile extends LibraryStatus {
  shortName: string;
  longName: string;
  /** Canon searches it. */
  on: boolean;
  /** The release name, or the day it was built here. */
  version: string;
  /** The name of the published release. */
  published: string;
  /** Canon can do without it: it can be switched off and removed. */
  optional: boolean;
}

export interface LibraryManagerState {
  files: LibraryFile[];
  /** This app can add and remove the files. */
  managed: boolean;
}

export interface LibraryManagerActions {
  switchOn(library: CorpusLibrary, on: boolean): void;
  install(library: CorpusLibrary): void;
  remove(library: CorpusLibrary): void;
}

export function libraryManager({
  appSettings,
}: AppModel): ViewModel<LibraryManagerState, LibraryManagerActions> {
  return {
    state: derived([appSettings.libraries, appSettings.settings], (status, settings) => ({
      files: librariesOf(status).map((file) => ({
        ...file,
        shortName: LIBRARY_NAMES[file.library].short,
        longName: LIBRARY_NAMES[file.library].long,
        on: libraryIsOn(file.library, settings),
        version: libraryVersion(file),
        published: latestRelease(file.library),
        optional: file.library !== "corpus",
      })),
      managed: status?.managed === true,
    })),
    actions: {
      switchOn: (library, on) => void appSettings.save(librarySwitch(library, on)),
      install: (library) => void appSettings.installLibrary(library),
      remove: (library) => void appSettings.removeLibrary(library),
    },
  };
}
