import type { Scope } from "../../db/appDb";
import { allValues } from "../../db/idVault";
import { resolveDeep, tokensIn } from "../../redact/idResolve";
import { UNSURE } from "../../redact/idText";
import { isMasked } from "../../redact/kinds";

/*
 * A model's answer about some pages, with the real value in place of each token.
 * It runs before anything reads the answer: the merge of two answers, the lists
 * of payers and the facts all compare and store what the return says, never a token.
 *
 * Each text stands on its own. One that holds a token its field can't take, a
 * miscopied one, or one that was not on the pages (it was made up, and may still
 * name someone else in this filing) becomes blank, as if the return left it
 * blank, and is counted. The amounts beside it hold no token and stay.
 */

export interface RealValues<Output> {
  output: Output;
  /* The texts that became blank. */
  leftOut: number;
}

export async function realValues<Output>(
  scope: Scope,
  output: Output,
  shown: ReadonlySet<string>,
): Promise<RealValues<Output>> {
  const values = new Map((await allValues(scope)).map(({ token, value }) => [token, value]));
  let leftOut = 0;

  async function realText(written: string, field: string): Promise<string> {
    const text = written.replaceAll(UNSURE, "");
    /* "XXX-XX-3826" is a redacted number: blank, like one under a black box. */
    if (isMasked(values.get(text.trim()) ?? "")) return "";
    try {
      if ([...tokensIn(text)].every((token) => shown.has(token))) {
        return (await resolveDeep(scope, { [field]: text })).value[field];
      }
    } catch {
      /* A refusal of redact/idResolve.ts, whose words are for a model that can ask the taxpayer. */
    }
    leftOut += 1;
    return "";
  }

  async function real(value: unknown, field: string): Promise<unknown> {
    if (typeof value === "string") return realText(value, field);
    if (Array.isArray(value)) {
      const items = await Promise.all(value.map((item) => real(item, field)));
      /* A blank name in a list of payers is no payer. */
      return items.filter((item) => item !== "");
    }
    if (value === null || typeof value !== "object") return value;
    const entries = Object.entries(value).map(async ([key, item]) => [key, await real(item, key)]);
    return Object.fromEntries(await Promise.all(entries));
  }

  return { output: (await real(output, "")) as Output, leftOut };
}
