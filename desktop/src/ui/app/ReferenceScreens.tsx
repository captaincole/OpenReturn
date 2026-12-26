/* The screens that belong to no return: Ask the Tax Code, the Reference Library and the evals. */
import { lazy, Suspense } from "react";
import type { CorpusStatus } from "../../kernel/types";
import { AskView } from "../AskView";
import { LibraryView } from "../LibraryView";
import type { AppServices } from "./useAppServices";
import type { Models } from "./useModels";
import type { Navigation } from "./useNavigation";

/* Development runs only: a build leaves out the evals and their documents. */
const EvalsView = import.meta.env.DEV
  ? lazy(async () => ({ default: (await import("../EvalsView")).EvalsView }))
  : null;

export function ReferenceScreens(props: {
  services: AppServices;
  nav: Navigation;
  models: Models;
  corpusStatus: CorpusStatus | null;
  canonReady: boolean;
}) {
  const { nav, models } = props;
  const { kernel, store } = props.services;
  const { section, setSection, law } = nav;

  return (
    <>
      {section === "ask" && (
        <AskView
          store={store}
          canonReady={props.canonReady}
          threadId={nav.askThreadId}
          onThread={nav.setAskThreadId}
          onOpenLaw={(blockId) => law.openFrom("ask", blockId)}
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
            openEval={nav.openEval}
            onOpenEval={nav.setOpenEval}
            onOpenSettings={() => setSection("settings")}
          />
        </Suspense>
      )}
    </>
  );
}
