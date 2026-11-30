/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^filing_status\.california$/,
    "the California filing status when it is not the federal one; absent, the California " +
      "return takes the federal status, which is every return but a registered domestic " +
      "partner's (facts/kinds/caRdp.ts). Whether the filer is an RDP is Cade's question",
  ],
  [
    /^ca_rdp\.adjustment\.(1h|4b|5b|7a|b3|b4|b6|b8c|b8t|b8v|b8z|c12|c17|c24d|c24z)$/,
    "a stated Schedule RDP column C adjustment the engine cannot see a need for (a California-only " +
      "IRA basis, the partner's health coverage, a home sale exclusion, a transfer between the " +
      "partners); absent means the line has no adjustment. The lines the return shows a need for " +
      "(1e, 5 and 20, and 6b and 21 on a separate return) are asked (schedule-rdp/resolveInfo.ts)",
  ],
];
