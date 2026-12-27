/* Forms & PDFs: the forms of a return, the lines of the open one, and its filled PDF. */
import type { FilingRecord } from "../core/filingStore";
import type { AppModel } from "../core/state/appModel";
import { NOT_FILLED, type FillsByForm } from "../core/state/formFills";
import { derived, StateCell } from "../core/state/readable";
import type { ReturnState } from "../core/state/returnStates";
import type { SerializedFormSummary } from "../engine/engineClient";
import type { ViewModel } from "./viewModel";

export type FormMode = "lines" | "pdf";

export interface FormsScreenState {
  forms: SerializedFormSummary[];
  visibleForms: SerializedFormSummary[];
  activeForm: SerializedFormSummary | undefined;
  showAllForms: boolean;
  lineFilter: string;
  mode: FormMode;
  filling: boolean;
  /** The PDF of the open form, made from the answers as they are now. */
  pdf: Uint8Array | null;
  note: string | null;
  canExport: boolean;
}

export interface FormsScreenActions {
  toggleAllForms(): void;
  filterLines(words: string): void;
  showMode(mode: FormMode): void;
  fill(): void;
  export(): void;
}

/* What the person chose on this screen. */
interface Choices {
  showAllForms: boolean;
  lineFilter: string;
  /** Lines or PDF, by form. */
  modes: Readonly<Record<string, FormMode>>;
}

const FIRST_CHOICES: Choices = { showAllForms: false, lineFilter: "", modes: {} };

function shownState(
  { summary, changedAt }: ReturnState,
  fills: FillsByForm,
  choices: Choices,
  selectedFormId: string,
  canSave: boolean,
): FormsScreenState {
  const forms = summary?.forms ?? [];
  const visibleForms = choices.showAllForms ? forms : forms.filter((form) => form.required);
  const activeForm =
    forms.find((form) => form.formId === selectedFormId) ?? visibleForms[0] ?? forms[0];
  const formId = activeForm?.formId ?? "";
  const { filling, pdf, note } = fills[formId] ?? NOT_FILLED;
  const outOfDate = pdf !== null && pdf.answersOf !== changedAt;
  return {
    forms,
    visibleForms,
    activeForm,
    showAllForms: choices.showAllForms,
    lineFilter: choices.lineFilter,
    mode: choices.modes[formId] ?? "lines",
    filling,
    pdf: outOfDate || !pdf ? null : pdf.bytes,
    note: outOfDate ? null : note,
    canExport: pdf !== null && !outOfDate && canSave,
  };
}

/** `selectedForm` is shared: Quick Jump and the Summary open a form too. */
export function formsScreen(
  { returns, fills }: AppModel,
  filing: FilingRecord,
  selectedForm: StateCell<string>,
): ViewModel<FormsScreenState, FormsScreenActions> {
  const choices = new StateCell(FIRST_CHOICES);
  const state = derived(
    [returns.of(filing), fills.of(filing.id), choices, selectedForm],
    (saved, filled, chosen, formId) => shownState(saved, filled, chosen, formId, fills.canExport),
  );

  function showMode(mode: FormMode) {
    const { activeForm } = state.get();
    if (!activeForm) return;
    const { formId } = activeForm;
    choices.update((chosen) => ({ ...chosen, modes: { ...chosen.modes, [formId]: mode } }));
  }

  return {
    state,
    actions: {
      showMode,
      toggleAllForms: () =>
        choices.update((chosen) => ({ ...chosen, showAllForms: !chosen.showAllForms })),
      filterLines: (lineFilter) => choices.update((chosen) => ({ ...chosen, lineFilter })),
      fill() {
        const { activeForm } = state.get();
        if (!activeForm) return;
        showMode("pdf");
        void fills.fill(filing, activeForm);
      },
      export() {
        const { activeForm, pdf } = state.get();
        if (activeForm && pdf) void fills.export(filing, activeForm);
      },
    },
  };
}
