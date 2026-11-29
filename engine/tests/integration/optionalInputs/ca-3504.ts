/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_tribal_member\.(taxpayer|spouse)$/,
    "each fact is a whole enrolled tribal member's certification (FTB 3504); whether the person " +
      "is a member who lives in California Indian country is Cade's question. FTB 3504 lists the " +
      "fact again while an answer inside it (line 1, line 2, the designee, line 4, line 5) is missing",
  ],
];
