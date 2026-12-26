/* The search of one library: what is typed, the filter, and the passages found. */
import { useEffect, useState } from "react";
import { lawPlaceOf, type LawPlace } from "../../canonHost/lawReader";
import { searchLibrary, type LibraryHit } from "../../canonHost/librarySearch";
import type { CorpusLibrary } from "../../kernel/types";
import type { JurisdictionFilter } from "./SearchForm";

/* On the California tab a bare number is California's: "17041" is "CA 17041". */
function citationTyped(library: CorpusLibrary, typed: string): string {
  const text = typed.trim();
  const isNumber = text[0] >= "0" && text[0] <= "9";
  return library === "law:CA" && isNumber ? `CA ${text}` : text;
}

export function useLibrarySearch(options: {
  library: CorpusLibrary;
  onError: (message: string | null) => void;
  onOpenLaw: (place: LawPlace) => void;
}) {
  const { library, onError, onOpenLaw } = options;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<JurisdictionFilter>("all");
  const [hits, setHits] = useState<LibraryHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const clearHits = () => setHits(null);

  useEffect(() => {
    setHits(null);
  }, [library]);

  async function search() {
    if (!query.trim()) return clearHits();
    const cited = library === "corpus" ? null : lawPlaceOf(citationTyped(library, query));
    if (cited) return onOpenLaw(cited);
    setSearching(true);
    onError(null);
    try {
      const jurisdictions = library === "corpus" && filter !== "all" ? [filter] : undefined;
      setHits(await searchLibrary({ query: query.trim(), library, jurisdictions, limit: 18 }));
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      setSearching(false);
    }
  }

  return { query, setQuery, filter, setFilter, hits, clearHits, searching, search };
}
