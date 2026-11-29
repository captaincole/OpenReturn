/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

/*
 * None of Schedule I-1's own. Its part fact (foreign_corporation.<slug>.schedule_i_1)
 * is not optional: each Schedule I-1 that a Form 5471 copy requires lists it
 * until it is stated. The corporation's main fact is optional in federal-5471.ts.
 */
export const OPTIONAL: Array<[RegExp, string]> = [];
