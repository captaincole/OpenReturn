/*
 * The queries of one Ask turn: the user's own question first, then the
 * judge's queries. The judge writes noun phrases ("premium tax credit
 * eligibility requirements"); a person asks a question, and so does the title
 * of a chart or a heading ("Can You Take the PTC?"). Without the question,
 * such a passage is never retrieved.
 */

/** How many of the judge's queries one turn searches. */
export const MAX_JUDGE_QUERIES = 3;

const sameWords = (one: string, other: string): boolean =>
  one.toLowerCase() === other.toLowerCase();

export function searchQueries(question: string, judgeQueries: readonly string[]): string[] {
  const own = question.trim();
  const fromJudge = judgeQueries
    .map((query) => query.trim())
    .filter((query) => query.length > 0 && !sameWords(query, own))
    .slice(0, MAX_JUDGE_QUERIES);
  return own.length > 0 ? [own, ...fromJudge] : fromJudge;
}
