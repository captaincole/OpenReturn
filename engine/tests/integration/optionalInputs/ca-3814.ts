/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_fresh_fruit_donation\.[^.]+$/,
    "each fact is one whole donation to a food bank (one FTB 3814 Part I row, from its " +
      "certificate); whether the taxpayer gave any is Cade's question. FTB 3814 lists the fact " +
      "again while an answer inside it (date, product, quantity, county, valuation) is missing",
  ],
  [
    /^ca_fresh_fruit_pass_through\.[^.]+$/,
    "each fact is a whole entity's pass-through new donated fresh fruits or vegetables credit " +
      "(FTB 3814 line 3, one K-1); whether the taxpayer has one is Cade's question. FTB 3814 " +
      "lists the fact again while an answer inside it (name, number, credit) is missing",
  ],
  [
    /^ca_fresh_fruit\.carryover_pre_2019$/,
    "recorded only when a prior-year carryover on FTB 3814 Part II line 4 includes a credit " +
      "generated before January 1, 2019 (7-year carryover period, R&TC 17053.88.5(f)); absent, " +
      "the carryover is from 2019 or later",
  ],
];
