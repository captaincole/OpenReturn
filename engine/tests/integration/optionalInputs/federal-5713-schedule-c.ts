/*
 * Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here.
 * Schedule C (Form 5713) has none: the schedule lists its tax-effect fact while an answer it holds is
 * missing, and a filed Form 1116 lists it while line 34 waits for it.
 */

export const OPTIONAL: Array<[RegExp, string]> = [];
