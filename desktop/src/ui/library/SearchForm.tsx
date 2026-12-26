/* The tabs of the library, and the search in the open one. */
import type { FormEvent, ReactNode } from "react";
import type { CorpusLibrary, Jurisdiction } from "../../kernel/types";

export type JurisdictionFilter = "all" | Jurisdiction;

const SECTION_EXAMPLE = { "law:federal": "469(g) or 1.469-5T", "law:CA": "17041(a)" };

export function SearchForm(props: {
  tabs: ReactNode;
  library: CorpusLibrary;
  filter: JurisdictionFilter;
  onFilter: (filter: JurisdictionFilter) => void;
  query: string;
  onQuery: (query: string) => void;
  searching: boolean;
  onSearch: (event: FormEvent) => void;
}) {
  const { library, query, searching } = props;
  return (
    <form onSubmit={props.onSearch} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {props.tabs}
        {library === "corpus" && (
          <select
            value={props.filter}
            onChange={(event) => props.onFilter(event.target.value as JurisdictionFilter)}
            className="desktop-input"
          >
            <option value="all">Federal and California</option>
            <option value="federal">Federal (IRS)</option>
            <option value="CA">California (FTB)</option>
          </select>
        )}
      </div>

      <div className="flex gap-2.5">
        <input
          value={query}
          onChange={(event) => props.onQuery(event.target.value)}
          placeholder={
            library === "corpus"
              ? "Type to find a document by title. Press Enter to search the text."
              : `Type a section, such as ${SECTION_EXAMPLE[library]}, or words to search for.`
          }
          className="desktop-input min-w-0 flex-1"
        />
        <button
          type="submit"
          disabled={searching || !query.trim()}
          className="desktop-btn desktop-btn-primary"
        >
          {searching ? "Searching…" : "Search the text"}
        </button>
      </div>
    </form>
  );
}
