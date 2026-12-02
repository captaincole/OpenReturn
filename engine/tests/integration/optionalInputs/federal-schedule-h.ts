/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^household_employment\.futa_employee\.[^.]+$/,
    "each fact is a whole household employee for Schedule H lines 15 and 20; an employee with a " +
      "household W-2 is asked for by the W-2's slug, with no W-2 the kind is asked while none is " +
      "recorded, and whether another employee exists is Cade's question",
  ],
  [
    /^household_employment\.state_unemployment\.[^.]+$/,
    "each fact is a whole state unemployment account (Schedule H lines 10, 13, 14 and 17); " +
      "with none recorded the engine asks household_employment.paid_state_unemployment, and " +
      "whether another account exists is Cade's question",
  ],
];
