import {
  foreignPartnershipStatementsOf,
  getPartnershipCapitalGainsFacts,
  makeForeignPartnershipStatementsKey,
  makePartnershipCapitalGainsFactKey,
  readForeignPartnershipFacts,
  type ForeignPartnershipStatementsFactValue,
} from "../../facts/index.js";
import {
  missingInputs,
  resolveMustFile,
  type MustFileFallback,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { categoriesFiled } from "../8865/categories.js";
import { isOwnedOnReturn } from "../8865/ownership.js";
import type { Form1065ScheduleDFilingInfo } from "./filingInfo.js";
import { partnershipScheduleD } from "./lines.js";

const DECISION_KEY = "decisions.scope.must_file_1065_schedule_d";

const NO_FACT =
  "Schedule D (Form 1065) files by decision, but no partnership_capital_gains fact states the partnership's totals.";

/* Schedule K capital gain/loss lines on Form 8865 requiring Schedule D (Form 1065) (schedule-d-form-1065-capital::b01). */
const CAPITAL_GAIN_LINES = ["8", "9a", "9b", "9c"] as const;

function hasScheduleKCapitalGains(
  statements: ForeignPartnershipStatementsFactValue | undefined,
): boolean {
  const amounts = statements?.distributiveShare?.amounts;
  if (amounts === undefined) return false;
  return CAPITAL_GAIN_LINES.some((line) => {
    const amount = amounts[line];
    return typeof amount === "number" && Number.isFinite(amount) && amount !== 0;
  });
}

/*
 * Who files: a partnership, to report its capital gains and losses on its own
 * return: "Attach to Form 1065 or Form 8865" (irs-1065-schd-face-2025::sec::face-header::b01);
 * "All Form 8865 Category 1 filers in partnerships having partnership items
 * described in the Instructions for Schedule D (Form 1065), Capital Gains and
 * Losses, must complete that schedule" (irs-8865-inst-2025::sec::schedule-d-form-1065-capital::b01).
 *
 * A Category 1 Form 8865 partnership reporting Schedule K lines 8, 9a, 9b, or 9c
 * triggers Schedule D (Form 1065) automatically and waits on
 * `partnership_capital_gains.<slug>` when absent. Otherwise, the schedule files
 * only by explicit decision `decisions.scope.must_file_1065_schedule_d` (pending
 * when partnership totals are stated with no decision; false with neither).
 */
export function resolve1065ScheduleDInfo(inputs: ResolverInputs): Form1065ScheduleDFilingInfo {
  const facts = getPartnershipCapitalGainsFacts(inputs.facts);
  const category1WithCapitalGains = readForeignPartnershipFacts(inputs.facts).partnerships.filter(
    (fact) =>
      isOwnedOnReturn(fact.value.owner, inputs) &&
      categoriesFiled(fact.value).category1 &&
      hasScheduleKCapitalGains(foreignPartnershipStatementsOf(inputs.facts, fact.slug)),
  );
  const fallbacks: MustFileFallback[] =
    category1WithCapitalGains.length > 0
      ? [
          {
            rule: "fact: a Category 1 Form 8865 partnership reports Schedule K capital gain/loss items (lines 8, 9a, 9b, or 9c)",
            value: true,
            triggeredByFactKeys: category1WithCapitalGains.map((fact) =>
              makeForeignPartnershipStatementsKey(fact.slug),
            ),
          },
        ]
      : facts.length === 0
        ? [{ rule: "fallback: no partnership totals stated, no decision", value: false }]
        : [];
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: DECISION_KEY,
    fallbacks,
  });
  const filed = { mustFile: { "form-1065-schedule-d": mustFile } };
  if (mustFile.value !== true) return filed;
  const existingKeys = new Set(facts.map((fact) => fact.key));
  const missingCapitalGains = category1WithCapitalGains
    .map((fact) => makePartnershipCapitalGainsFactKey(fact.slug))
    .filter((key) => !existingKeys.has(key));
  if (facts.length === 0 && missingCapitalGains.length === 0) {
    return { ...filed, form1065ScheduleDGap: NO_FACT };
  }
  return {
    ...filed,
    ...(facts.length > 0
      ? {
          form1065ScheduleDCopies: facts.map((fact) => partnershipScheduleD(fact.key, fact.value)),
        }
      : {}),
    missingInputs: {
      "form-1065-schedule-d": missingInputs(
        Object.fromEntries(missingCapitalGains.map((key) => [key, undefined])),
      ),
    },
  };
}
