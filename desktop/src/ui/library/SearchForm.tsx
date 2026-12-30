/* The search in the open tab of the library, and its switch between federal and California. */
import type { FormEvent } from "react";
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

export function JurisdictionSwitch(props: {
  tab: "forms" | "law";
  filter: JurisdictionFilter;
  onPick: (filter: JurisdictionFilter) => void;
}) {
  return <Choice options={JURISDICTIONS[props.tab]} value={props.filter} onPick={props.onPick} />;
}

export function SearchForm(props: {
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
    <form onSubmit={submit} className="flex gap-2.5">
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
    </form>
  );
}
