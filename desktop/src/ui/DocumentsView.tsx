/*
 * The document shelf: add files or a whole folder, see what each file is, and
 * put the readings of a tax year into a return. A file is analyzed once; the
 * reading stays here for every return and estimate that needs it.
 */
import { useState } from "react";
import type { ShelfProfile } from "../core/documentShelf";
import type { AppModel } from "../core/state/appModel";
import { documentsScreen } from "../viewModels/documentsScreen";
import { AddDocuments } from "./documents/AddDocuments";
import { DocumentList } from "./documents/DocumentList";
import { DropArea } from "./documents/DropArea";
import {
  ModelNeeded,
  NotAnalyzed,
  Notice,
  ReturnOfferLine,
  WorkProgress,
} from "./documents/ShelfBanners";
import { useViewModel } from "./useViewModel";

export function DocumentsView(props: {
  model: AppModel;
  profile: ShelfProfile;
  onOpenSettings: () => void;
}) {
  const [state, actions] = useViewModel(() => documentsScreen(props.model, props.profile));
  const { work, notice } = state;
  const [dragOver, setDragOver] = useState(false);

  return (
    <DropArea onDragOver={setDragOver} onFiles={actions.add}>
      <div className="mx-auto max-w-[820px] space-y-5">
        <AddDocuments
          dragOver={dragOver}
          canPick={state.canPick}
          onPick={actions.pick}
          onFiles={actions.add}
        />

        {work && <WorkProgress work={work} />}
        {notice && <Notice text={notice} onClose={actions.closeNotice} />}
        {state.needsModel && <ModelNeeded onOpenSettings={props.onOpenSettings} />}
        {state.notAnalyzed > 0 && (
          <NotAnalyzed count={state.notAnalyzed} onAnalyze={actions.analyzeRest} />
        )}

        {state.offers.map((offer) => (
          <ReturnOfferLine
            key={offer.filing.id}
            offer={offer}
            disabled={work !== null}
            onTake={() => actions.takeInto(offer.filing.id)}
          />
        ))}

        <DocumentList
          groups={state.groups}
          canAnalyze={state.canAnalyze}
          onAnalyze={actions.analyze}
          onRemove={actions.remove}
        />
      </div>
    </DropArea>
  );
}
