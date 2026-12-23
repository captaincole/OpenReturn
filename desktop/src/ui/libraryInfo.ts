/* What the status bar and Settings say about each library file. */
import corpusManifest from "../../../canon/seed/corpus.manifest.json";
import lawManifest from "../../../canon/seed/law.manifest.json";
import type { DesktopSettings } from "../core/filingStore";
import type { CorpusLibrary, CorpusStatus, LibraryStatus } from "../kernel/types";

export const LIBRARY_ORDER: CorpusLibrary[] = ["corpus", "law:federal", "law:CA"];

export const LIBRARY_NAMES: Record<CorpusLibrary, { short: string; long: string }> = {
  corpus: { short: "Instructions", long: "IRS and FTB forms, instructions and publications" },
  "law:federal": { short: "Federal law", long: "Internal Revenue Code and Treasury regulations" },
  "law:CA": { short: "California law", long: "California Revenue and Taxation Code" },
};

/** The published release each library file is compared with: its name and its size. */
const RELEASES: Record<CorpusLibrary, { version: string; sizeBytes: number | null }> = {
  corpus: { version: corpusManifest.version, sizeBytes: corpusManifest.sizeBytes },
  "law:federal": {
    version: lawManifest.version,
    sizeBytes: lawManifest.files.find((file) => file.jurisdiction === "federal")?.sizeBytes ?? null,
  },
  "law:CA": {
    version: lawManifest.version,
    sizeBytes: lawManifest.files.find((file) => file.jurisdiction === "CA")?.sizeBytes ?? null,
  },
};

export function librariesOf(status: CorpusStatus | null): LibraryStatus[] {
  const found = status?.libraries ?? [];
  return LIBRARY_ORDER.flatMap((library) => found.filter((item) => item.library === library));
}

/** The release name when the file is the published one, else the date it was built here. */
export function libraryVersion(library: LibraryStatus): string {
  if (!library.exists) return "Not installed";
  const release = RELEASES[library.library];
  if (release.sizeBytes === library.sizeBytes) return release.version;
  const day = library.lastIngested?.slice(0, 10);
  return day ? `Built here on ${day}` : "Built here";
}

export function latestRelease(library: CorpusLibrary): string {
  return RELEASES[library].version;
}

/** The corpus is always searched; a law library can be switched off in Settings. */
export function libraryIsOn(library: CorpusLibrary, settings: DesktopSettings): boolean {
  if (library === "law:federal") return settings.lawFederalOn;
  if (library === "law:CA") return settings.lawCaOn;
  return true;
}

export function withLibraryOn(
  settings: DesktopSettings,
  library: CorpusLibrary,
  on: boolean,
): DesktopSettings {
  if (library === "law:federal") return { ...settings, lawFederalOn: on };
  if (library === "law:CA") return { ...settings, lawCaOn: on };
  return settings;
}

export function sizeLabel(bytes: number): string {
  const megabytes = bytes / (1024 * 1024);
  return megabytes >= 1000 ? `${(megabytes / 1024).toFixed(2)} GB` : `${megabytes.toFixed(0)} MB`;
}
