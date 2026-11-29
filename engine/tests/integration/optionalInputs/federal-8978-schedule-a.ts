/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

/*
 * None of its own: Schedule A (Form 8978) reads the same facts as Form 8978
 * (the Forms 8986 and the year facts), and federal-8978.ts gives their reasons.
 */
export const OPTIONAL: Array<[RegExp, string]> = [];
