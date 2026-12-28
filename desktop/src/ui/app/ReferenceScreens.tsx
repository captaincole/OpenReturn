/* The screens that belong to no return: Ask the Tax Code, the Reference Library and the evals. */
import { lazy, Suspense } from "react";
import type { CorpusStatus } from "../../kernel/types";
import type { Navigation } from "../../viewModels/navigation";
import type { NavSection } from "../../viewModels/sections";
import { AskView } from "../AskView";
import { LibraryView } from "../LibraryView";
import { useReadable } from "../useViewModel";
import type { AppServices } from "./useAppServices";
import type { Models } from "./useModels";

/* Development runs only: a build leaves out the evals and their documents. */
const EvalsView = import.meta.env.DEV
  ? lazy(async () => ({ default: (await import("../EvalsView")).EvalsView }))
  : null;

export function ReferenceScreens(props: {
  services: AppServices;
  nav: Navigation;
  section: NavSection;
  models: Models;
  corpusStatus: CorpusStatus | null;
}) {
  const { nav, section, models } = props;
  const { model, kernel } = props.services;
  const position = useReadable(nav.law);
  const openEval = useReadable(nav.openEval);
  const law = { ...position, go: nav.goToLaw, back: nav.backFromLaw };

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
        <LibraryView kernel={kernel} corpusStatus={props.corpusStatus} law={law} />
      )}
      {section === "evals" && EvalsView && (
        <Suspense fallback={null}>
          <EvalsView
            kernel={kernel}
            model={models.cadeModel}
            modelReady={models.modelReady}
            openEval={openEval}
            onOpenEval={nav.openEval.set}
            onOpenSettings={() => nav.show("settings")}
          />
        </Suspense>
      )}
    </>
  );
}
