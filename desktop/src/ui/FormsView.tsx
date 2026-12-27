import type { FilingRecord } from "../core/filingStore";
import type { AppModel } from "../core/state/appModel";
import type { StateCell } from "../core/state/readable";
import { formsScreen } from "../viewModels/formsScreen";
import { FormHeader } from "./forms/FormHeader";
import { FormLines } from "./forms/FormLines";
import { FormList } from "./forms/FormList";
import { PdfPreview } from "./forms/PdfPreview";
import { useObjectUrl } from "./useObjectUrl";
import { useViewModel } from "./useViewModel";

export function FormsView(props: {
  model: AppModel;
  filing: FilingRecord;
  selectedForm: StateCell<string>;
}) {
  const { model, filing, selectedForm } = props;
  const [screen, actions] = useViewModel(() => formsScreen(model, filing, selectedForm));
  const { activeForm, mode, filling, pdf, lineFilter } = screen;
  const pdfUrl = useObjectUrl(pdf);

  return (
    <div className="flex h-full overflow-hidden">
      <FormList
        forms={screen.forms}
        visibleForms={screen.visibleForms}
        activeForm={activeForm}
        showAllForms={screen.showAllForms}
        onToggleAllForms={actions.toggleAllForms}
        onSelectForm={selectedForm.set}
      />

      {/* Center form detail / PDF viewer */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {activeForm ? (
          <>
            <FormHeader
              form={activeForm}
              mode={mode}
              onMode={actions.showMode}
              pdfStatus={screen.note}
              rendering={filling}
              filled={pdf !== null}
              onFill={actions.fill}
              onExport={screen.canExport ? actions.export : null}
            />

            {mode === "pdf" ? (
              <PdfPreview
                form={activeForm}
                pdfUrl={pdfUrl}
                rendering={filling}
                onFill={actions.fill}
              />
            ) : (
              <FormLines
                form={activeForm}
                lineFilter={lineFilter}
                onLineFilter={actions.filterLines}
              />
            )}
          </>
        ) : (
          <div
            className="flex flex-1 items-center justify-center text-[14px]"
            style={{ color: "var(--text-tertiary)" }}
          >
            Select a form to inspect its lines and filled PDF.
          </div>
        )}
      </div>
    </div>
  );
}
