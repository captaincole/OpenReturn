/*
 * "Analyze a Return": add a filed 2024 or 2025 return, of anybody, see its picture and
 * ask Cade about it. A studied return is kept apart from the person's own taxes until
 * they say it is their own.
 */
import { useRef } from "react";
import type { ShelfProfile } from "../core/documentShelf";
import type { AppModel } from "../core/state/appModel";
import { analyzeScreen } from "../viewModels/analyzeScreen";
import { ReturnScreen } from "./analyze/ReturnScreen";
import { StartScreen } from "./analyze/StartScreen";
import { useViewModel } from "./useViewModel";

export function AnalyzeView(props: {
  model: AppModel;
  /** Where a return goes when the person says it is their own. */
  ownProfile: ShelfProfile;
  onOpenSettings: () => void;
}) {
  const [state, actions] = useViewModel(() => analyzeScreen(props.model, props.ownProfile));
  const fileInput = useRef<HTMLInputElement>(null);
  const { open } = state;

  return (
    <div className="h-full overflow-y-auto">
      {open ? (
        <ReturnScreen key={open.id} study={open} working={state.working} actions={actions} />
      ) : (
        <StartScreen
          state={state}
          onAdd={state.canPick ? actions.pick : () => fileInput.current?.click()}
          onDropFile={actions.add}
          onAddPublished={actions.addPublished}
          onOpen={actions.open}
          onOpenSettings={props.onOpenSettings}
        />
      )}
      <input
        ref={fileInput}
        type="file"
        accept=".pdf"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) actions.add(file);
        }}
      />
    </div>
  );
}
