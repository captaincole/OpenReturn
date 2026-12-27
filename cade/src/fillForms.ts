/*
 * Fills the blank PDFs of a computed return. The app can give a filler of its own: the desktop
 * fills them in a worker, because the work takes seconds and would freeze its window.
 */
import type { EvaluatedScenario } from "@openreturn/engine";
import { fillForm, type FilledForm } from "./fillForm";
import { loadBlankPdf } from "./formAssets";

export type { FilledForm };

export type FormFiller = (scenario: EvaluatedScenario, formIds: string[]) => Promise<FilledForm[]>;

const fillHere: FormFiller = async (scenario, formIds) => {
  const filled: FilledForm[] = [];
  for (const formId of formIds) filled.push(await fillForm(scenario, formId, loadBlankPdf));
  return filled;
};

let fill: FormFiller = fillHere;

/** Null gives back the filler that runs in place. */
export function setFormFiller(filler: FormFiller | null): void {
  fill = filler ?? fillHere;
}

/** The filled forms, in the order of the ids. */
export const fillForms: FormFiller = (scenario, formIds) => fill(scenario, formIds);
