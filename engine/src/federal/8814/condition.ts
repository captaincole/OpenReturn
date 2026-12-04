/*
 * One condition of the election for one child: the reason the election is not
 * available (barred: the child gets no Form 8814), an engine gap, the answers
 * it waits for, or none of them.
 */

export interface Condition {
  barred?: string;
  gap?: string;
  missing: string[];
}

export const met: Condition = { missing: [] };
export const fails = (barred: string): Condition => ({ barred, missing: [] });
export const engineGap = (gap: string): Condition => ({ gap, missing: [] });
export const waitsFor = (key: string): Condition => ({ missing: [key] });

/* A yes/no answer that bars the election on `bars`: waits while it is missing. */
export function answerCondition(
  value: boolean | undefined,
  key: string,
  bars: boolean,
  gap: string,
): Condition {
  if (value === undefined) return waitsFor(key);
  return value === bars ? fails(gap) : met;
}
