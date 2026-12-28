/* The tabs of the library, and the search in the open one. */
import type { FormEvent, ReactNode } from "react";
import type { CorpusLibrary } from "../../kernel/types";
import type {
  JurisdictionFilter,
  LibraryScreenActions,
  LibraryScreenState,
} from "../../viewModels/libraryScreen";

const SECTION_EXAMPLE = { "law:federal": "469(g) or 1.469-5T", "law:CA": "17041(a)" };

export function SearchForm(props: {
  tabs: ReactNode;
  library: CorpusLibrary;
  state: LibraryScreenState;
  actions: LibraryScreenActions;
}) {
  const { library, state, actions } = props;
  const { query, filter, searching } = state;

  function submit(event: FormEvent) {
    event.preventDefault();
    actions.search();
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {props.tabs}
        {library === "corpus" && (
          <select
            value={filter}
            onChange={(event) => actions.filterBy(event.target.value as JurisdictionFilter)}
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
          onChange={(event) => actions.write(event.target.value)}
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
