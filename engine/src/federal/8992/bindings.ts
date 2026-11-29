/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { formatDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { shareholderIdentifyingNumber, shareholderName } from "../8992-schedule-a/header.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8992Figures, Form8992FilingInfo } from "./filingInfo.js";
import type { Form8992PartI, Form8992PartII } from "./lines.js";
import type { Form8992 } from "./types.js";

/*
 * MANUAL EDIT: every field. The amounts are Schedule A's (resolveInfo.ts,
 * lines.ts): blank while Schedule A waits for an answer, unsupported with its
 * gap. Part II is blank when Part I line 3 is 0 or less (part-i::b01).
 */

type Spec = FormSpec<Form8992, Form8992FilingInfo>;

/* The form's figures, or the gap that makes every line unsupported. */
const figured =
  <T extends string | number>(
    pick: (figures: Form8992Figures, info: Form8992FilingInfo) => T | undefined,
  ) =>
  (_: unknown, info: Form8992FilingInfo): T | Unsupported | undefined => {
    if (info.form8992Gap !== undefined) return unsupported(info.form8992Gap);
    return info.form8992Figures === undefined ? undefined : pick(info.form8992Figures, info);
  };

const partI = (line: keyof Form8992PartI) => figured((figures) => figures.lines.partI[line]);
const partII = (line: keyof Form8992PartII) => figured((figures) => figures.lines.partII?.[line]);

const bindings: Spec["bindings"] = {
  // Name change: "include the prior name(s) in parentheses" (name-change::b01); no fact states one.
  "0.header.filer_name": figured((_, info) => namesOnReturn(info)),
  // Item A: "The identifying number of an individual is the individual's social security number" (item-a-identifying-number::b01).
  "0.header.a_filer_identifying_number": figured((_, info) => info.taxpayerSSN),
  "0.header.us_shareholder_name": figured((figures, info) =>
    shareholderName(info, figures.shareholder),
  ),
  // Item B (item-b-identifying-number::b01): only when the shareholder's name differs.
  "0.header.b_us_shareholder_identifying_number": figured((figures, info) =>
    shareholderIdentifyingNumber(info, figures.shareholder),
  ),
  "0.part1.1_sum_net_tested_income": partI("line1"),
  "0.part1.2_sum_net_tested_loss": partI("line2"),
  "0.part1.3_net_cfc_tested_income": partI("line3"),
  "0.part2.1_net_cfc_tested_income": partII("line1"),
  "0.part2.2_deemed_tangible_income_return": partII("line2"),
  "0.part2.3a_sum_tested_interest_expense": partII("line3a"),
  "0.part2.3b_sum_tested_interest_income": partII("line3b"),
  "0.part2.3c_specified_interest_expense": partII("line3c"),
  "0.part2.4_net_dtir": partII("line4"),
  "0.part2.5_gilti": partII("line5"),
};

const formatSsn = (value: unknown): string => SSN.format(value as Parameters<typeof SSN.format>[0]);

export function register(): void {
  defineForm<Form8992, Form8992FilingInfo>("form-8992", {
    bindings,
    formatters: {
      "0.header.a_filer_identifying_number": formatSsn,
      "0.header.b_us_shareholder_identifying_number": formatSsn,
      // Line 2 ends in the form's printed ")": a trailing space keeps the last digit clear of it.
      "0.part1.2_sum_net_tested_loss": (value) => `${formatDollars(value as number)} `,
    },
  });
}
