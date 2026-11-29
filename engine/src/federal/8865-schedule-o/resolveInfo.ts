import {
  foreignPartnershipTransferOf,
  makeForeignPartnershipTransferKey,
  readForeignPartnershipFacts,
  type ForeignPartnershipFact,
} from "../../facts/index.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { categoriesFiled } from "../8865/categories.js";
import { missingAnswers } from "./answers.js";
import type { Form8865ScheduleOFilingInfo, ScheduleOCopy } from "./filingInfo.js";

const DECISION_KEY = "decisions.scope.must_file_8865_schedule_o";

const NO_FILER =
  "Schedule O (Form 8865) files by decision, but no foreign_partnership fact makes the filer a Category 3 filer.";

function copyOf(
  partnership: ForeignPartnershipFact,
  facts: ResolverInputs["facts"],
): ScheduleOCopy {
  const transferKey = makeForeignPartnershipTransferKey(partnership.slug);
  const transfer = foreignPartnershipTransferOf(facts, partnership.slug);
  return {
    partnershipKey: partnership.key,
    partnership: partnership.value,
    transferKey,
    answers: transfer?.value,
    missing:
      transfer === undefined ? [transferKey] : missingAnswers(transfer.value, partnership.value),
  };
}

/*
 * Who files: "Category 3 filers must complete Schedule O"
 * (irs-8865-inst-2025::sec::schedule-o-form-8865-transfer-of::b01), one with
 * the Form 8865 of each foreign partnership ("Complete a separate Form 8865
 * and the applicable schedules for each foreign partnership",
 * who-must-file::b01). Each foreign_partnership fact whose filer files as a
 * Category 3 filer (federal/8865/categories.ts) files one copy. The explicit
 * decision wins over the facts, both ways.
 *
 * What it reads: the partnership's fact (the header, lines 1a and 1b) and the
 * Schedule O fact foreign_partnership.<slug>.schedule_o. A copy whose Schedule
 * O fact is absent, or lacks an answer its rows call for, prints its header,
 * leaves the rest blank and lists the fact as a missing input.
 *
 * What it sends: nothing. A gain recognized on a transfer is reported where a
 * sale is reported (Form 4797, Form 8949), from that form's own fact; Schedule
 * O is not a second source of it (QUESTIONS.md, "What it sends").
 */
export function resolve8865ScheduleOInfo(inputs: ResolverInputs): Form8865ScheduleOFilingInfo {
  const { partnerships } = readForeignPartnershipFacts(inputs.facts);
  const filing = partnerships.filter((fact) => categoriesFiled(fact.value).category3);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: DECISION_KEY,
    fallbacks: [
      {
        rule: `fact: ${filing.length} foreign partnership(s) with a Category 3 filer`,
        value: filing.length > 0,
        triggeredByFactKeys: filing.map((fact) => fact.key),
      },
    ],
  });
  const filed = { mustFile: { "form-8865-schedule-o": mustFile } };
  if (mustFile.value !== true) return filed;
  if (filing.length === 0) return { ...filed, form8865ScheduleOGap: NO_FILER };
  const copies = filing.map((fact) => copyOf(fact, inputs.facts));
  const waiting = copies.filter((copy) => copy.missing.length > 0);
  return {
    ...filed,
    form8865ScheduleOCopies: copies,
    missingInputs: {
      "form-8865-schedule-o": missingInputs(
        Object.fromEntries(waiting.map((copy) => [copy.transferKey, undefined])),
      ),
    },
  };
}
