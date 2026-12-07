/*
 * One Schedule O for each Form 5471 copy whose categories complete a part of
 * it: "Complete a separate Schedule O for each foreign corporation for which
 * information must be reported" (irs-5471-scho-face-2025::sec::face-header::b01).
 * Each copy knows the corporation (Form 5471's copy), the parts it completes
 * and its answers; an answer a required part still needs keeps the part fact
 * key in the form's missingInputs.
 */

import {
  getForeignCorporationScheduleOFacts,
  makeForeignCorporationScheduleOFactKey,
  type ForeignCorporationScheduleOValue,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { form5471Totals, type Form5471Copy } from "../5471/corporations.js";
import { scheduleOParts, type ScheduleOParts } from "./lines.js";

export interface ScheduleOCopy extends ScheduleOParts {
  /* The corporation's Form 5471: its identity, categories and period. */
  corporation: Form5471Copy;
  /* foreign_corporation.<slug>.schedule_o */
  key: string;
  answers?: ForeignCorporationScheduleOValue;
  /* True while a required part waits for an answer. */
  waiting: boolean;
}

export interface ScheduleOTotals {
  copies: ScheduleOCopy[];
}

/* Part II asks every section: an empty list states that nothing applies. */
const PART_II_SECTIONS = [
  "shareholdersFiling",
  "officersAndDirectors",
  "acquisitions",
  "dispositions",
  "transfers",
] as const satisfies ReadonlyArray<keyof ForeignCorporationScheduleOValue>;

function isWaiting(parts: ScheduleOParts, answers: ForeignCorporationScheduleOValue | undefined) {
  if (answers === undefined) return true;
  if (parts.partI && answers.officerReports === undefined) return true;
  return parts.partII && PART_II_SECTIONS.some((section) => answers[section] === undefined);
}

/* Every copy from the facts, or undefined with no foreign corporation fact. */
export function scheduleOTotals(inputs: ResolverInputs): ScheduleOTotals | undefined {
  const form5471 = form5471Totals(inputs);
  if (form5471 === undefined) return undefined;
  const answersBySlug = new Map(
    getForeignCorporationScheduleOFacts(inputs.facts).map((fact) => [fact.slug, fact.value]),
  );
  const copies = form5471.copies.flatMap((corporation): ScheduleOCopy[] => {
    const parts = scheduleOParts(
      corporation.fact.categories,
      corporation.fact.dormantSummaryFiling === true,
      corporation.fact.finalReturn === true,
    );
    if (!parts.partI && !parts.partII) return [];
    const answers = answersBySlug.get(corporation.slug);
    return [
      {
        ...parts,
        corporation,
        key: makeForeignCorporationScheduleOFactKey(corporation.slug),
        answers,
        waiting: isWaiting(parts, answers),
      },
    ];
  });
  return { copies };
}
