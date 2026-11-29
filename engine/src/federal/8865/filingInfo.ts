import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8865Copy, Form8865GapCopy } from "./copy.js";

export interface Form8865FilingInfo extends BaseFilingInfo {
  /* One copy for each foreign partnership whose filer files; set only when the form files. */
  form8865Copies?: Array<Form8865Copy | Form8865GapCopy>;
  /* Which partnership this copy is for (renderCopies sets it); absent means the first. */
  form8865CopyIndex?: number;
  /* Why every field is unsupported: the decision files the form, but no partnership puts the filer in a category. */
  form8865Gap?: string;
}
