/*
 * Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here.
 * Schedule B (Form 5713) has none: it lists the method and the amounts fact while either is missing,
 * and the boycott report is optional on Form 5713's file (federal-5713.ts).
 */

export const OPTIONAL: Array<[RegExp, string]> = [];
