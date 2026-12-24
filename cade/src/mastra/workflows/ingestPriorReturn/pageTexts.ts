import type { z } from "zod";
import type { Scope } from "../../db/appDb";
import { createTokenizer } from "../../db/idVault";
import { type PageText, tokenizedPages } from "../../documents/forModel";
import { type Limits, NOTES, type Refusal, REFUSALS } from "../../documents/page";
import { retryFailures } from "../../documents/read";
import { tokensIn } from "../../redact/idResolve";
import { UNSURE } from "../../redact/idText";
import { stopIfHeldIdsRemain } from "../../redact/outboundCheck";
import { ImportError } from "./errors";
import { realValues } from "./realValues";
import type { PageRequest, ReturnPages } from "./returnPages";
import type { triageBatchSchema } from "./schemas";
import { runVisionJudge } from "./visionJudge";

/*
 * The return as text, for an import with REDACT_IDS on. The file is read once, on
 * this computer (documents/), and a request holds the text of its pages with a
 * token in place of every value that must not leave. An answer's tokens become
 * real values again before anyone else sees it (realValues.ts).
 *
 * What could not be read never reaches the model, and nobody is there to ask: so
 * each such page, and each value left out, is a warning for the taxpayer.
 */

/* A whole return with its statements. It is read in the background, so OCR has more time than in a chat. */
export const IMPORT_LIMITS: Limits = { pages: 300, pictures: 60 };

/* Added to a step's own instructions, which are written for pictures. */
export const TEXT_RULES = `The pages are not images. You get their text, read on the taxpayer's own computer, with its lines and columns kept: a value stands under its label or to its right. The line "--- Original Page N ---" stands above each page.
- A token such as [SSN-1] or [EIN-2] stands for a real value on the page. It is not a redaction: where a field asks for that value, return the token exactly as written, brackets included. Never make one up and never change one.
- [x] is a checked box and [ ] an empty one; an X next to a box also checks it. Other check marks are lost. When the text does not show whether a box is checked, return "unknown", never "no".
- ${UNSURE.trim()} follows a word, a number or a token that was hard to read and may be wrong. Treat it as blank: return "" for a text and leave out the line of an amount.
- A line such as [${NOTES.picture}] says what is missing. Do not guess it.`;

const TRY_AGAIN = `Your last answer held a token that is not on these pages, or one that its field cannot hold. Copy each token exactly as it is written on the page, or return "" for that field.`;

/* "3-5, 9" */
function inRanges(numbers: readonly number[]): string {
  const ranges: Array<[number, number]> = [];
  for (const each of [...numbers].sort((left, right) => left - right)) {
    const last = ranges.at(-1);
    if (last && each === last[1] + 1) last[1] = each;
    else ranges.push([each, each]);
  }
  return ranges.map(([from, to]) => (from === to ? `${from}` : `${from}-${to}`)).join(", ");
}

/* "Page 9 was not read. <why>", or one line for all the pages with that reason. */
function aboutPages(numbers: readonly number[], what: string, why: string): string {
  if (numbers.length === 1) return `Page ${numbers[0]} was ${what}. ${why}`;
  return `Pages ${inRanges(numbers)} were ${what}, each for this reason: ${why}`;
}

/* What the taxpayer has to know of the pages before any is asked about. */
function warningsOf(pages: readonly PageText[]): string[] {
  const numbersOf = (fits: (page: PageText) => boolean) =>
    pages.filter(fits).map(({ number }) => number);
  const lines: Array<[numbers: number[], what: string, why: string]> = [
    ...(Object.keys(REFUSALS) as Refusal[]).map((reason): [number[], string, string] => [
      numbersOf(({ refused }) => refused === reason),
      "not read",
      REFUSALS[reason],
    ]),
    ...Object.values(NOTES).map((note): [number[], string, string] => [
      numbersOf(({ text }) => text.includes(`[${note}]`)),
      "read in part",
      note,
    ]),
    [
      numbersOf(({ text }) => text.includes(UNSURE)),
      "hard to read in places",
      "Check what was taken from it against your own copy.",
    ],
  ];
  return lines
    .filter(([numbers]) => numbers.length > 0)
    .map(([numbers, what, why]) => aboutPages(numbers, what, why));
}

/* The forms a triage answer names, for the pages it was asked about; the ones it skipped are named to the taxpayer. */
function onlyAsked(
  { pages: named }: z.infer<typeof triageBatchSchema>,
  asked: readonly number[],
  warnings: string[],
): z.infer<typeof triageBatchSchema> {
  const pages = named.filter(({ page }) => asked.includes(page));
  const skipped = asked.filter((number) => !pages.some(({ page }) => page === number));
  if (skipped.length > 0) {
    warnings.push(aboutPages(skipped, "not used", "The model did not say what form it is."));
  }
  return { pages };
}

function aboutBlanks(pages: readonly number[], count: number): string {
  const what = count === 1 ? "A name or number" : `${count} names or numbers`;
  const where = `page${pages.length === 1 ? "" : "s"} ${inRanges(pages)}`;
  return `${what} on ${where} could not be matched to the return, so nothing was taken for it.`;
}

export async function returnTexts(scope: Scope, bytes: Uint8Array): Promise<ReturnPages> {
  retryFailures();
  const read = await tokenizedPages(await createTokenizer(scope), bytes, IMPORT_LIMITS);
  if ("refused" in read) throw new ImportError(REFUSALS[read.refused]);
  const texts = new Map(
    read.pages.filter(({ refused }) => !refused).map(({ number, text }) => [number, text]),
  );
  const warnings = warningsOf(read.pages);
  if (texts.size === 0) throw new ImportError(warnings.join(" "));

  /* One request. `shown` holds the pages it was about, and `tokens` the ones that stand on them. */
  async function judge<Schema extends z.ZodType>(request: PageRequest<Schema>, more?: string) {
    const { id, instructions, prompt, schema } = request;
    const shown = [...new Set(request.pages)].filter((number) => texts.has(number));
    const pages = shown.map((number) => `--- Original Page ${number} ---\n${texts.get(number)}`);
    const content = [prompt, ...pages, ...(more ? [more] : [])].map((text) => ({
      type: "text" as const,
      text,
    }));
    const messages = [{ role: "user" as const, content }];
    await stopIfHeldIdsRemain(messages, scope);
    const judged = await runVisionJudge(id, `${instructions}\n\n${TEXT_RULES}`, messages, schema);
    return { ...judged, shown, tokens: tokensIn(messages) };
  }

  async function ask<Schema extends z.ZodType>(request: PageRequest<Schema>) {
    const first = await judge(request);
    if (request.step === "triage") {
      const named = first.output as z.infer<typeof triageBatchSchema>;
      return { ...first, output: onlyAsked(named, first.shown, warnings) as z.infer<Schema> };
    }
    const answer = await realValues(scope, first.output, first.tokens);
    if (answer.leftOut === 0) return { ...first, output: answer.output };
    /* A wrong token may be a slip: once more, and what is still wrong is left out. */
    const second = await judge(request, TRY_AGAIN);
    const { output, leftOut } = await realValues(scope, second.output, second.tokens);
    if (leftOut > 0) warnings.push(aboutBlanks(second.shown, leftOut));
    return {
      output,
      inputTokens: first.inputTokens + second.inputTokens,
      outputTokens: first.outputTokens + second.outputTokens,
    };
  }

  return { count: read.pages.length, readable: [...texts.keys()], warnings, ask };
}
