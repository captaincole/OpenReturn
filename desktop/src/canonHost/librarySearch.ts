/* The Reference Library's search box and the command palette: Canon's own search. */
import { hybridSearchRefDocs } from "../../../canon/src/db/corpusSearch";
import { jurisdictionOfLibrary, type Library } from "../../../canon/src/db/libraryNames";
import type { Jurisdiction } from "../../../canon/src/jurisdiction";
import { searchLaw } from "../../../canon/src/law/lawSearch";
import { libraryInstalled } from "./libraryDb";

export interface LibraryHit {
  blockId: string;
  citation: string;
  text: string;
}

export async function searchLibrary(args: {
  query: string;
  library?: Library;
  jurisdictions?: Jurisdiction[];
  limit: number;
  /** "fts" for a search on each key press: it asks no model for a vector. */
  mode?: "fts" | "hybrid";
}): Promise<LibraryHit[]> {
  const { query, library = "corpus", jurisdictions, limit, mode } = args;
  if (!(await libraryInstalled(library)))
    throw new Error("This library is not installed, or it is switched off in Settings.");
  if (library === "corpus") return hybridSearchRefDocs({ query, jurisdictions, limit, mode });
  return searchLaw({ query, jurisdictions: [jurisdictionOfLibrary(library)], limit, mode });
}
