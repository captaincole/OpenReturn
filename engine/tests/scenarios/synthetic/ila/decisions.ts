/* The made-up taxpayer's answers (README.md). */

import type { AIDecisionRow } from "../../../../src/facts/rows.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { ILA_TAX_YEAR, ILA_USER_ID } from "./facts.js";

const dec = (key: string, decision: unknown, rationale: string) =>
  decisionRow({ userId: ILA_USER_ID, taxYear: ILA_TAX_YEAR, key, decision, rationale });

export const ilaDecisions: AIDecisionRow[] = [
  dec(
    "decisions.scope.must_file_federal",
    false,
    "A nonresident by the closer connection exception; her only U.S. income is dividends, taxed in full by withholding at source, so she files no 2025 return and mails Form 8840 by itself.",
  ),
  dec("decisions.scope.must_file_ca_540", false, "Never in California."),
  dec("decisions.scope.ca_residency", "non_resident", "Lived in Canada and Mexico in 2025."),
];
