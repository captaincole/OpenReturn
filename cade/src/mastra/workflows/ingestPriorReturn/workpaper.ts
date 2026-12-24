import { priorYearWorkpaper } from "@openreturn/engine";
import type { PriorYearIngestRunRow } from "../../db/priorYearIngestRuns";
import { redactIds } from "../../models";

/*
 * The workpaper of last year's return as the taxpayer and Cade see it. The engine
 * builds it from the facts, which can't say what is missing from them. With
 * REDACT_IDS on, what the last import could not read stands with the warnings:
 * the card shows those, and Cade is told to bring them up.
 */
export function workpaperOf(
  scenario: Parameters<typeof priorYearWorkpaper>[0],
  runs: readonly PriorYearIngestRunRow[],
): ReturnType<typeof priorYearWorkpaper> {
  const workpaper = priorYearWorkpaper(scenario);
  const last = redactIds() ? runs.find((run) => run.status === "completed") : undefined;
  if (!last?.warnings.length) return workpaper;
  return { ...workpaper, warnings: [...workpaper.warnings, ...last.warnings] };
}
