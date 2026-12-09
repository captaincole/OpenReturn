import {
  FORM_1118_FILER_KEY,
  FORM_1118_SCHEDULE_J_KEY,
  getForm1118CategoryFacts,
  getForm1118FilerFact,
  getForm1118ScheduleHFact,
  getForm1118ScheduleJFact,
  type Form1118CategoryFact,
  type Form1118FilerValue,
  type Form1118ScheduleHValue,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { hasExcessForeignTaxes } from "../1118-schedule-k/filing.js";
import {
  hasScheduleJActivity,
  isCategoryComplete,
  isCreditElection,
  isFilerComplete,
} from "./complete.js";
import { form1118Figures, type Form1118Figures } from "./figures.js";
import type { Form1118FilingInfo } from "./filingInfo.js";
import { form1118Links, type CategoryLinks } from "./links.js";

const MUST_FILE_KEY = "decisions.scope.must_file_1118";
/* With no category stated, the pending answer names the kind of fact (corporate_ftc.category.<slug>) Cade records. */
const ANY_CATEGORY_KEY = "corporate_ftc.category";

/*
 * Who files: "Any corporation that elects the benefits of the foreign tax
 * credit under section 901 must complete and attach Form 1118", and
 * "individuals must complete and attach a Form 1118 to their income tax
 * return if they make the election under section 962" (irs-1118-inst-2025::sec::who-must-file::b01,
 * ::b02). The engine prepares no corporation's return, and nothing in the
 * facts names a section 962 election, so the form files ONLY by the decision
 * decisions.scope.must_file_1118, never from facts: an individual's own
 * foreign taxes are Form 1116's. The answers are the filer's own facts
 * (facts/kinds/corporateForeignTaxCredit.ts): the filer, one fact for each
 * separate category (one copy, spec.ts) and Schedule H. Lines that the
 * instructions take from Schedules I, J and K read those schedules when they
 * file (links.ts), and the form waits while they wait. Form 1040 line 16
 * reads its section 78 amounts and its credit for the tax of the election
 * (federal/section962Tax.ts); it sends nothing to Schedule 3.
 */
export function resolve1118Info(inputs: ResolverInputs): Form1118FilingInfo {
  const scheduleJ = getForm1118ScheduleJFact(inputs.facts);
  const scheduleJActivity = hasScheduleJActivity(scheduleJ);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "fallback: corporate_ftc.schedule_j reports OFL/ODL/SLL activity (Schedule A + Schedule J filing)",
        value: scheduleJActivity,
        triggeredByFactKeys: scheduleJActivity ? [FORM_1118_SCHEDULE_J_KEY] : [],
      },
      {
        rule: "fallback: filed only by the decision (section 962 or a corporation's return)",
        value: false,
      },
    ],
  });
  const filed = { mustFile: { "form-1118": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-1118": [] } };
  const filer = getForm1118FilerFact(inputs.facts);
  const decided = inputs.decisionByKey.get(MUST_FILE_KEY) === true;
  const electsCredit = isCreditElection(filer, decided);
  const categories = getForm1118CategoryFacts(inputs.facts);
  const waiting = [
    ...(isFilerComplete(filer, electsCredit) ? [] : [FORM_1118_FILER_KEY]),
    ...(categories.length === 0 ? [ANY_CATEGORY_KEY] : []),
    ...categories.filter((fact) => !isCategoryComplete(fact.value)).map((fact) => fact.key),
  ];
  if (waiting.length > 0 || !isFilerComplete(filer, electsCredit)) {
    return {
      ...filed,
      form1118ElectsCredit: electsCredit,
      missingInputs: { "form-1118": waiting },
    };
  }
  const scheduleH = getForm1118ScheduleHFact(inputs.facts);
  if (!electsCredit) {
    const figures = form1118Figures(filer, categories, scheduleH, undefined, {
      electsCredit: false,
    });
    return {
      ...filed,
      form1118ElectsCredit: false,
      missingInputs: { "form-1118": [] },
      form1118: figures,
    };
  }
  const links = form1118Links(inputs, categories);
  if (links.waiting.length > 0) {
    return {
      ...filed,
      form1118ElectsCredit: true,
      missingInputs: { "form-1118": links.waiting },
    };
  }
  const { figures, asked } = withScheduleKAnswersAsked(
    filer,
    categories,
    scheduleH,
    links.byCategory,
    links.summaryGap,
  );
  return {
    ...filed,
    form1118ElectsCredit: true,
    missingInputs: { "form-1118": asked },
    form1118: figures,
  };
}

/*
 * A category with no Schedule K answers and no stated carryover files
 * Schedule K only when it has excess foreign taxes this year
 * (federal/1118-schedule-k/filing.ts), which this form's own lines 1a to 4
 * and 13 tell. Then Schedule K asks for its history, and line 5 waits for
 * it: lines 5 and 6 stay blank, and line 14 is line 13 either way. Those
 * lines do not read line 5, so the second pass changes nothing else.
 */
function withScheduleKAnswersAsked(
  filer: Form1118FilerValue,
  categories: readonly Form1118CategoryFact[],
  scheduleH: Form1118ScheduleHValue | undefined,
  byCategory: ReadonlyMap<string, CategoryLinks>,
  summaryGap?: string,
): { figures: Form1118Figures; asked: string[] } {
  const options = { electsCredit: true, summaryGap };
  const first = form1118Figures(filer, categories, scheduleH, byCategory, options);
  const waitingCategories = categories.filter((category) => {
    const part = byCategory.get(category.key)?.scheduleK;
    const copy = first.copies.find((each) => each.key === category.key);
    return part?.kind === "waitsIfExcess" && hasExcessForeignTaxes(copy);
  });
  if (waitingCategories.length === 0) return { figures: first, asked: [] };
  const waits = new Set(waitingCategories.map((category) => category.key));
  const withWaits = new Map(
    [...byCategory].map(([key, links]) => [key, { ...links, carryoverWaits: waits.has(key) }]),
  );
  const asked = waitingCategories.map((category) => {
    const part = byCategory.get(category.key)?.scheduleK;
    return part?.kind === "waitsIfExcess" ? part.key : category.key;
  });
  return { figures: form1118Figures(filer, categories, scheduleH, withWaits, options), asked };
}
