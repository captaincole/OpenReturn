/*
 * Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here.
 * Schedule E (Form 5471) has none: its one fact, foreign_corporation.<slug>.schedule_e, is a missing
 * input whenever the corporation's Form 5471 completes the schedule and the fact is absent.
 */

export const OPTIONAL: Array<[RegExp, string]> = [];
