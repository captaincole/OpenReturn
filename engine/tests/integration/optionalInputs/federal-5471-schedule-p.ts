/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

/*
 * None. Schedule P reads one fact per corporation,
 * foreign_corporation.<slug>.schedule_p, and lists it while it is missing or
 * an answer inside it is missing (federal/5471-schedule-p/copies.ts). The
 * corporation's own fact is optional in federal-5471.ts.
 */
export const OPTIONAL: Array<[RegExp, string]> = [];
