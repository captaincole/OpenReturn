/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

/*
 * Schedule O lists its fact (foreign_partnership.<slug>.schedule_o) as a
 * missing input whenever the partnership's filer is a Category 3 filer, so
 * the fact is required and nothing here is optional.
 */
export const OPTIONAL: Array<[RegExp, string]> = [];
