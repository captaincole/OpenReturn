/*
 * What is an amount by its form alone: a currency sign before it, a comma before each three
 * digits, or cents. An amount decides the return and names nobody, so no rule may hide one
 * or cut it in two (find.ts, besideAmounts).
 *
 * With no comma it has few digits: "$123456789" may be a number on file, and outboundCheck.ts
 * would stop a request with it. A part of a longer number, of an email address or of a row of
 * values with no space between them, "Dana,12,345 Oak St", is no amount.
 */
const GROUPED = "\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?";
const AMOUNT = new RegExp(
  `(?:\\p{Sc} ?(?:${GROUPED}|\\d{1,6}\\.\\d{1,2}|\\d{1,7})(?:[kKmMbB](?!\\p{L}))?` +
    `|(?<![\\p{L}\\p{N}_@]|\\p{N}[./-]|\\S,)(?:${GROUPED}|\\d{1,6}\\.\\d{2}))` +
    `(?![\\p{L}\\p{N}@]|[.,/]\\d|-\\d{2}-\\d|-\\d{4})`,
  "gu",
);

export const amountsIn = (src: string) =>
  [...src.matchAll(AMOUNT)].map(({ index, 0: { length } }) => ({
    start: index,
    end: index + length,
  }));
