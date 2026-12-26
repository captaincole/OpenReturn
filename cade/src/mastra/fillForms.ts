/*
 * Fills the blank PDFs of a computed return. The app can give a filler of its own: the desktop
 * fills them in a worker, because the work takes seconds and would freeze its window.
 */
import { renderForm, type EvaluatedScenario } from "@openreturn/engine";
import { loadBlankPdf } from "./formAssets";

export interface FilledForm {
  formId: string;
  pdfBytes: Uint8Array;
  linesPopulated: number;
  /** A non-empty list is a soft regression. */
  warnings: string[];
}

export type FormFiller = (scenario: EvaluatedScenario, formIds: string[]) => Promise<FilledForm[]>;

const fillHere: FormFiller = async (scenario, formIds) => {
  const filled: FilledForm[] = [];
  for (const formId of formIds) {
    const { pdfBytes, rendered, warnings } = await renderForm(scenario, formId, loadBlankPdf);
    filled.push({ formId, pdfBytes, linesPopulated: rendered.size, warnings });
  }
  return filled;
};

let fill: FormFiller = fillHere;

/** Null gives back the filler that runs in place. */
export function setFormFiller(filler: FormFiller | null): void {
  fill = filler ?? fillHere;
}

/** The filled forms, in the order of the ids. */
export const fillForms: FormFiller = (scenario, formIds) => fill(scenario, formIds);
