/* The screens that belong to no return: Ask the Tax Code, the Reference Library and the evals. */
import { lazy, Suspense } from "react";
import type { AppModel } from "../../core/state/appModel";
import type { CorpusStatus } from "../../kernel/types";
import type { Navigation } from "../../viewModels/navigation";
import type { NavSection } from "../../viewModels/sections";
import { AskView } from "../AskView";
import { LibraryView } from "../LibraryView";

/* Development runs only: a build leaves out the evals and their documents. */
const EvalsView = import.meta.env.DEV
  ? lazy(async () => ({ default: (await import("../EvalsView")).EvalsView }))
  : null;

export function ReferenceScreens(props: {
  model: AppModel;
  nav: Navigation;
  section: NavSection;
  corpusStatus: CorpusStatus | null;
}) {
  const { model, nav, section } = props;
  return (
    <>
      {section === "ask" && (
        <AskView
          model={model}
          openThread={nav.askThread}
          onOpenLaw={(blockId) => nav.openLaw("ask", blockId)}
        />
      )}
      {section === "library" && (
        <LibraryView model={model} nav={nav} corpusStatus={props.corpusStatus} />
      )}
      {section === "evals" && EvalsView && (
        <Suspense fallback={null}>
          <EvalsView model={model} nav={nav} />
        </Suspense>
      )}
    </>
  );
}
