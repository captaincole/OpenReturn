import { getPartnershipCapitalGainsFacts } from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form1065ScheduleDFilingInfo } from "./filingInfo.js";
import { partnershipScheduleD } from "./lines.js";

const DECISION_KEY = "decisions.scope.must_file_1065_schedule_d";

const NO_FACT =
  "Schedule D (Form 1065) files by decision, but no partnership_capital_gains fact states the partnership's totals.";

/*
 * Who files: a partnership, to report its capital gains and losses on its own
 * return: "Attach to Form 1065 or Form 8865" (irs-1065-schd-face-2025::sec::face-header::b01);
 * "Use Schedule D (Form 1065) to report ... The total capital gains and losses
 * from transactions reported on Form 8949 ... Capital gains from installment
 * sales ... Partnership's share of net capital gains and losses ... from
 * partnerships, estates, and trusts ... Capital gain distributions"
 * (irs-1065-schd-inst-2025::sec::general-instructions::b01).
 *
 * The engine does not prepare the partnership's return (Form 1065) and will not.
 * The schedule files ONLY by the explicit decision
 * decisions.scope.must_file_1065_schedule_d, never from the individual's facts.
 * Its amounts are the partnership's own stated totals (partnership_capital_gains
 * facts), never the individual's Form 8949 or 1099-B facts. It sends nothing to
 * Form 1040, Schedule D (Form 1040) or Schedule E: a partner's share reaches the
 * individual's return only through the Schedule K-1 facts (passThrough/).
 *
 * With partnership totals stated and no decision, the decision is pending: the
 * totals are recorded only to print this schedule, so Cade asks. With none, the
 * schedule does not file.
 */
export function resolve1065ScheduleDInfo(inputs: ResolverInputs): Form1065ScheduleDFilingInfo {
  const facts = getPartnershipCapitalGainsFacts(inputs.facts);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: DECISION_KEY,
    fallbacks:
      facts.length === 0
        ? [{ rule: "fallback: no partnership totals stated, no decision", value: false }]
        : [],
  });
  const filed = { mustFile: { "form-1065-schedule-d": mustFile } };
  if (mustFile.value !== true) return filed;
  if (facts.length === 0) return { ...filed, form1065ScheduleDGap: NO_FACT };
  return {
    ...filed,
    form1065ScheduleDCopies: facts.map((fact) => partnershipScheduleD(fact.key, fact.value)),
  };
}
