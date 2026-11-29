/*
 * Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here.
 * Schedule P (Form 8865) has none: its one fact, foreign_partnership.<slug>.schedule_p, is a
 * missing input while the partnership's filer is a Category 4 filer, and the partnership's own
 * fact is optional in federal-8865.ts.
 */

export const OPTIONAL: Array<[RegExp, string]> = [];
