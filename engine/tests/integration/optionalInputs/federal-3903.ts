/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^armed_forces_move\.[^.]+$/,
    "each fact is a whole Armed Forces move (Form 3903); whether one happened is Cade's question",
  ],
];
