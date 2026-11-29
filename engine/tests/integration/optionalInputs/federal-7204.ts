/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

/*
 * None of Form 7204's own. The contested tax fact (contested_foreign_tax.<slug>)
 * is one fact for Form 7204 and Schedule C (Form 1116): its entry is in
 * federal-1116-schedule-c.ts, next to the fact kind's first form. The election
 * is not optional: Form 7204 lists it until it is answered.
 */
export const OPTIONAL: Array<[RegExp, string]> = [];
