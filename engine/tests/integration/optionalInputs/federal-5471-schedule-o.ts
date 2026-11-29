/*
 * Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here.
 * Schedule O (Form 5471) has none: its one answer, foreign_corporation.<slug>.schedule_o, is a
 * missing input of every copy that waits for it (federal/5471-schedule-o/resolveInfo.ts).
 */

export const OPTIONAL: Array<[RegExp, string]> = [];
