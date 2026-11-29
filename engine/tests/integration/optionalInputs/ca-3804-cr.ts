/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_pte_elective_credit\.[^.]+$/,
    "each fact is a whole electing entity's PTE elective tax credit (FTB 3804-CR Part I, one " +
      "row); whether the taxpayer has one is Cade's question. FTB 3804-CR lists the fact again " +
      "while an answer inside it (name, number, credit) is missing",
  ],
  [
    /^prior_year\.ca_pte_elective_credit_carryover$/,
    "an answer Cade records only when the user carries a PTE elective tax credit from 2024; " +
      "above 0 it files FTB 3804-CR, which asks for it whenever it files",
  ],
];
