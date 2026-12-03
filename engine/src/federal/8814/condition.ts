/* One condition of the election for one child: a gap, the answers it waits for, or neither. */

export interface Condition {
  gap?: string;
  missing: string[];
}

export const met: Condition = { missing: [] };
export const fails = (gap: string): Condition => ({ gap, missing: [] });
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
