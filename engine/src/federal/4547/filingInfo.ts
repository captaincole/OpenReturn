import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form4547Copy } from "./lines.js";
import type { Form4547Preparer } from "./preparer.js";

export interface Form4547FilingInfo extends BaseFilingInfo {
  /* One copy for each elector and each two children (irs-4547-inst-2025::sec::part-ii-child-s-information::b01). */
  form4547Copies?: Form4547Copy[];
  /* Which copy this is (renderCopies sets it); absent means the first. */
  form4547CopyIndex?: number;
  /* The paid preparer section of every copy; absent when the filer prepares the form (preparer.ts). */
  form4547Preparer?: Form4547Preparer;
}
