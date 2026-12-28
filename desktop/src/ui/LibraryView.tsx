import type { AppModel } from "../core/state/appModel";
import { libraryScreen } from "../viewModels/libraryScreen";
import type { Navigation } from "../viewModels/navigation";
import { Choice } from "./Choice";
import { FormGraphView } from "./formGraph/FormGraphView";
import { LawReader } from "./LawReader";
import { FormList, LawList } from "./library/DocumentList";
import { DocumentReader } from "./library/DocumentReader";
import { SearchForm } from "./library/SearchForm";
import { SearchHits } from "./library/SearchHits";
import { useViewModel } from "./useViewModel";

const TABS = [
  ["graph", "Form graph"],
  ["forms", "Forms and publications"],
  ["law", "The law"],
] as const;

export function LibraryView({ model, nav }: { model: AppModel; nav: Navigation }) {
  const [state, actions] = useViewModel(() => libraryScreen(model, nav));
  const { tab, law, open, hits, problem } = state;
  const tabs = <Choice options={TABS} value={tab} onPick={actions.openTab} />;

  if (law) return <LawReader law={law} onGo={actions.goToLaw} onBack={actions.backFromLaw} />;
  if (tab === "graph") return <FormGraphView model={model} tabs={tabs} />;
  if (open) return <DocumentReader open={open} chartOf={state.chartOf} actions={actions} />;

  return (
    <div className="h-full overflow-y-auto px-8 py-6">
      <div className="mx-auto max-w-[820px] space-y-4">
        <SearchForm tabs={tabs} tab={tab} state={state} actions={actions} />

        {problem && (
          <div
            className="rounded-xl border px-4 py-3 text-[13.5px]"
            style={{ background: "var(--danger-bg)", color: "var(--danger-fg)" }}
          >
            {problem}
          </div>
        )}

        {hits ? (
          <SearchHits
            hits={hits}
            query={state.query}
            onClose={actions.closeSearch}
            onOpenLaw={actions.openLaw}
          />
        ) : tab === "forms" ? (
          <FormList rows={state.rows} onOpen={actions.openDocument} />
        ) : (
          <LawList
            books={state.books}
            sections={state.sectionCounts}
            onOpen={actions.openDocument}
          />
        )}
      </div>
    </div>
  );
}
