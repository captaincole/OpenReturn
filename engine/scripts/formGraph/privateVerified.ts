/*
 * Aggregated verified coverage from gitignored private scenarios: counts and
 * cross-field reads only, with no per-scenario names or return values.
 */

export interface PrivateVerifiedSummary {
  scenarios: number;
  /* formId → count of private verified scenarios that file the form. */
  forms: Record<string, number>;
  /* fieldId → count of private verified scenarios that gave the field a value. */
  fields: Record<string, number>;
  /* reader fieldId → sorted fieldIds it read across private verified scenarios. */
  reads: Record<string, string[]>;
}

interface PrivateScenarioRun {
  name?: string;
  hasAnswerKey: boolean;
  formIds: string[];
  fields: Array<{
    fieldId: string;
    hasValue: boolean;
    reads: string[];
  }>;
}

const sortRecord = <T>(entries: Array<[string, T]>): Record<string, T> =>
  Object.fromEntries(entries.sort(([left], [right]) => left.localeCompare(right)));

export function summarizePrivateRuns(runs: PrivateScenarioRun[]): PrivateVerifiedSummary {
  const verified = runs.filter((run) => run.hasAnswerKey);
  const formCounts = new Map<string, number>();
  const fieldCounts = new Map<string, number>();
  const readMap = new Map<string, Set<string>>();
  for (const run of verified) {
    for (const formId of new Set(run.formIds)) {
      formCounts.set(formId, (formCounts.get(formId) ?? 0) + 1);
    }
    const valued = new Set<string>();
    for (const field of run.fields) {
      if (field.hasValue) valued.add(field.fieldId);
      for (const read of field.reads) {
        if (read === field.fieldId) continue;
        const set = readMap.get(field.fieldId) ?? new Set<string>();
        set.add(read);
        readMap.set(field.fieldId, set);
      }
    }
    for (const fieldId of valued) {
      fieldCounts.set(fieldId, (fieldCounts.get(fieldId) ?? 0) + 1);
    }
  }
  return {
    scenarios: verified.length,
    forms: sortRecord([...formCounts.entries()]),
    fields: sortRecord([...fieldCounts.entries()]),
    reads: sortRecord([...readMap.entries()].map(([key, values]) => [key, [...values].sort()])),
  };
}
