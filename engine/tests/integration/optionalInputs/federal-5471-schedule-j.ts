/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

/*
 * None: Schedule J lists its one fact, foreign_corporation.<slug>.schedule_j,
 * as a missing input whenever a Form 5471 copy requires it (copies.ts). The
 * corporation's own fact is Form 5471's (federal-5471.ts).
 */
export const OPTIONAL: Array<[RegExp, string]> = [];
