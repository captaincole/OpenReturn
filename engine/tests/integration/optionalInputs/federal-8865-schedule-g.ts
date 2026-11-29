/*
 * Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here.
 * Schedule G (Form 8865) has none: a partnership that needs the schedule and has no
 * foreign_partnership.<slug>.schedule_g fact lists that fact as a missing input.
 * The partnership fact itself is Form 8865's optional input (federal-8865.ts).
 */

export const OPTIONAL: Array<[RegExp, string]> = [];
