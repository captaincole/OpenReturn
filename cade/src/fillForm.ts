/* Fills the blank PDF of one form. Apart from fillForms.ts: the desktop's worker has no files. */
import { pendingInputs, readyToFile, renderForm, type EvaluatedScenario } from "@openreturn/engine";
import { stampUnfinished } from "./tools/core/stampUnfinished";

export interface FilledForm {
  formId: string;
  pdfBytes: Uint8Array;
  linesPopulated: number;
  /** The return is not ready to file, and each page of the PDF says so. */
  unfinished: boolean;
  /** A non-empty list is a soft regression. */
  warnings: string[];
}

export async function fillForm(
  scenario: EvaluatedScenario,
  formId: string,
  loadBlank: Parameters<typeof renderForm>[2],
): Promise<FilledForm> {
  const { pdfBytes, rendered, warnings } = await renderForm(scenario, formId, loadBlank);
  const unfinished = !readyToFile(pendingInputs(scenario));
  return {
    formId,
    pdfBytes: unfinished ? await stampUnfinished(pdfBytes) : pdfBytes,
    linesPopulated: rendered.size,
    unfinished,
    warnings,
  };
}
