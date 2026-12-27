import { PLACEHOLDER_RE } from "@openreturn/engine";
import { allValues } from "../../../cade/src/mastra/db/idVault";
import { KINDS } from "../../../cade/src/mastra/redact/kinds";
import { isReadHere } from "../../../cade/src/mastra/redact/setting";
import { kindOf } from "../../../cade/src/mastra/redact/tokens";
import type { PlanItem } from "./memory";

export { followReadHere, isReadHere } from "../../../cade/src/mastra/redact/setting";

export const READ_HERE = "Read documents on this computer";

/**
 * For what gives a model a file, or a file's words, outside of a return's conversation. Tokens
 * belong to a return, and without one there is nowhere to keep what they stand for.
 */
export function stopIfReadHere(what: string, reason = "it sends the model the file itself"): void {
  if (!isReadHere()) return;
  throw new Error(
    `${what} is off while "${READ_HERE}" is on, because ${reason}. ` +
      `Enter the figures by hand, or give Cade a supporting document in a return.`,
  );
}

/** Shows a person the value where Cade wrote its token, and of an ID number the last four digits. */
export async function valueShower(scope: {
  userId: string;
  filingId: string;
}): Promise<(text: string) => string> {
  const values = new Map((await allValues(scope)).map(({ token, value }) => [token, value]));
  return (text) =>
    text.replace(PLACEHOLDER_RE, (token) => {
      const value = values.get(token);
      if (value === undefined) return token;
      const isNumber = KINDS[kindOf(token)].family === "number";
      return isNumber ? `…${value.replace(/[^\p{L}\d]/gu, "").slice(-4)}` : value;
    });
}

/** Values belong to the current filing's display, never to the plan the model reads. */
export function displayPlan(plan: PlanItem[], show: (text: string) => string): PlanItem[] {
  return plan.map((item) => ({
    ...item,
    title: show(item.title),
    ...(item.note !== undefined ? { note: show(item.note) } : {}),
  }));
}
