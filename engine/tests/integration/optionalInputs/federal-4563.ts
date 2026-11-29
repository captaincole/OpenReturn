/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^american_samoa_exclusion\.(taxpayer|spouse)$/,
    "each fact is a whole person's Form 4563 (Parts I and II); whether the person is a bona " +
      "fide resident of American Samoa with income to exclude is Cade's question. Form 4563 " +
      "lists the fact again while an answer inside it (Part I) is missing",
  ],
];
