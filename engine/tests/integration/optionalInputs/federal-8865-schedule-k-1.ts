/*
 * Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here.
 * Schedule K-1 (Form 8865) has none: a copy whose K-1 fact (the filer's own
 * k1.foreign_partnership.<id>, or foreign_partnership.<slug>.partner_k1s for
 * another partner) is not recorded lists that fact as a missing input. The
 * partnership fact itself is Form 8865's optional input (federal-8865.ts).
 */

export const OPTIONAL: Array<[RegExp, string]> = [];
