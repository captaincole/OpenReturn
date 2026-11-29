/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^section_965\.(inclusion|other_liability|s_corporation|deferred)\.[^.]+$/,
    "each fact is one whole line of last year's Form 965-A (Part I with its Part II line, a " +
      "Part III row or a Part IV row); whether one exists is Cade's question. Form 965-A lists " +
      "a Part III year's Part I line, and a triggered liability whose amount or election is missing",
  ],
];
