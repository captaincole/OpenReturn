/*
 * "Complete a separate form FTB 3820 for the credit generated and for each
 * Schedule K-1 with credit received from a PTE and attach them to the tax
 * return. Do not report credit generated as a qualified taxpayer and credits
 * received from PTEs on the same form FTB 3820"
 * (ca-3820-inst-2025::sec::specific-line-instructions::b01). Copy 0 is the
 * business's own form when it files; each Schedule K-1 takes the next copy, in
 * the order recorded. The header prints on each copy.
 */

import type { Form3820FilingInfo, HighRoadOwnForm, HighRoadPassThroughForm } from "./filingInfo.js";

export type FormOnCopy =
  { kind: "own"; form: HighRoadOwnForm } | { kind: "pass_through"; form: HighRoadPassThroughForm };

/* Every form, the own form first. */
export function formsOf(info: Form3820FilingInfo | undefined): FormOnCopy[] {
  return [
    ...(info?.highRoadOwn === undefined ? [] : [{ kind: "own" as const, form: info.highRoadOwn }]),
    ...(info?.highRoadPassThrough ?? []).map((form) => ({ kind: "pass_through" as const, form })),
  ];
}

/* The copies the return needs: one for each form, at least one. */
export const form3820CopyCount = (info: Form3820FilingInfo | undefined): number =>
  Math.max(1, formsOf(info).length);

/* The form one copy prints; undefined past the last. */
export const formOnCopy = (info: Form3820FilingInfo, copyIndex: number): FormOnCopy | undefined =>
  formsOf(info)[copyIndex];
