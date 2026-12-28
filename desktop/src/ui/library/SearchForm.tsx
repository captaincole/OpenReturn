/* The tabs of the library, and the search in the open one. */
import type { FormEvent, ReactNode } from "react";
import type {
  JurisdictionFilter,
  LibraryScreenActions,
  LibraryScreenState,
} from "../../viewModels/libraryScreen";
import { Choice } from "../Choice";

const BOTH = ["all", "Federal and California"] as const;
const ONE = [
  ["federal", "Federal"],
  ["CA", "California"],
] as const;
const JURISDICTIONS: Record<"forms" | "law", readonly (readonly [JurisdictionFilter, string])[]> = {
  forms: [BOTH, ...ONE],
  law: ONE,
};

export function SearchForm(props: {
  tabs: ReactNode;
  tab: "forms" | "law";
  state: LibraryScreenState;
  actions: LibraryScreenActions;
}) {
  const { tab, state, actions } = props;
  const { query, filter, searching } = state;

  function submit(event: FormEvent) {
    event.preventDefault();
    actions.search();
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {props.tabs}
        <Choice options={JURISDICTIONS[tab]} value={filter} onPick={actions.filterBy} />
      </div>

      <div className="flex gap-2.5">
        <input
          value={query}
          onChange={(event) => actions.write(event.target.value)}
          placeholder={
            tab === "forms"
              ? "Type to find a document by title. Press Enter to search the text."
              : `Type a section, such as ${filter === "CA" ? "17041(a)" : "469(g) or 1.469-5T"}, or words to search for.`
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
