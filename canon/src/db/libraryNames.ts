import type { Jurisdiction } from "../jurisdiction";

/*
 * The names of the library files, with no database and no file system: libsql.ts opens the
 * files on a server, and the desktop app opens them in its Rust kernel.
 */
export type LawLibrary = `law:${Jurisdiction}`;
export type Library = "corpus" | LawLibrary;

const LAW_MARK = "law:";

/** The law file of one jurisdiction: "law:federal", "law:CA". */
export const lawLibrary = (jurisdiction: Jurisdiction): LawLibrary => `${LAW_MARK}${jurisdiction}`;

export const isLawLibrary = (library: Library): library is LawLibrary => library !== "corpus";

export const jurisdictionOfLibrary = (library: LawLibrary): Jurisdiction =>
  library.slice(LAW_MARK.length) as Jurisdiction;

/** "federal.db", "ca.db": the jurisdiction code in lower case. */
export const lawFileName = (jurisdiction: Jurisdiction): string =>
  `${jurisdiction.toLowerCase()}.db`;
