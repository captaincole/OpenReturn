/*
 * Form 5713 rules shared by its pages: the report or its gap, a Yes/No
 * question, and the person numbers of column (2). The page rules are in
 * bindings.ts (pages 1 and 2) and tables.ts (the tables of lines 8 to 13b).
 */

import type { FormAccessor } from "../../defineForm.js";
import type { BoycottPerson } from "../../facts/kinds/internationalBoycott.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import type { Form1118FilingInfo } from "../1118/filingInfo.js";
import type { Form8873FilingInfo } from "../8873/filingInfo.js";
import type { Form5713FilingInfo, Form5713Report } from "./filingInfo.js";
import { identifyingNumberText, type RowActivity } from "./lines.js";

/* Line 6a and line 7d read Form 1116's and Form 1118's slots; line 6e and line 7j read Form 8873's. */
export type Info = Form5713FilingInfo &
  Form1116FilingInfo &
  Form1118FilingInfo &
  Form8873FilingInfo;
export type Rule = (form: FormAccessor<unknown>, info: Info) => unknown;

/* The PDF limit (QUESTIONS.md, "Proposals for a discussion"). */
export const NO_BOX = (line: string) =>
  `Line ${line} is No, and the No box cannot be reached: the PDF's Yes and No boxes for line ${line} are one checkbox field with two widgets, and the fill checks only its first state, Yes.`;

/* A line the report fills: the form-wide gap, else the report's own answer. */
export function reported(read: (report: Form5713Report, info: Info) => unknown): Rule {
  return (_, info) => {
    if (info.form5713Gap !== undefined) return unsupported(info.form5713Gap);
    return info.form5713 === undefined ? undefined : read(info.form5713, info);
  };
}

/* A Yes/No question: Yes checks the box; No is a gap (NO_BOX); undefined waits. */
export function yesNo(line: string, answer: boolean | undefined): true | Unsupported | undefined {
  if (answer === undefined) return undefined;
  return answer ? true : unsupported(NO_BOX(line));
}

/* The SSN of the person a row names, formatted; undefined while it is not recorded. */
function personNumber(info: Info, person: BoycottPerson): string | undefined {
  const ssn = person === "taxpayer" ? info.taxpayerSSN : info.spouseSSN;
  return ssn === undefined ? undefined : SSN.format(ssn);
}

/* Column (2) of a row (lines.ts identifyingNumberText). */
export function rowIdentifyingNumber(info: Info, row: RowActivity): string | undefined {
  const number = personNumber(info, row.person);
  return number === undefined ? undefined : identifyingNumberText(number, row.entity);
}
