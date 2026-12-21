import { MONEY_WORDS, OTHER_FIELD_LABELS } from "./idLabels";

/*
 * What Cade's last message asks for. A bare reply ("4455667788", "1250") has no
 * label of its own, so whether it is an account number or an amount depends on
 * the question it answers, wherever in the message that question stands.
 */

/* A sentence ends at its mark, also inside bold or quotes, or with its line. The "1." of a list is not one. */
const SENTENCE_END = /(?<=[.?!][*_"')\]]*)(?<!^\s*\d{1,2}\.)[^\S\n]+|\n+/m;
const IS_QUESTION = /\?[*_"')\]]*$/;
const LIST_ITEM = /^\s*(?:[-*\u2022]|\d{1,2}[.)])\s/;
/* "Please share your account number.": a request with no question mark. */
const IS_REQUEST =
  /^\W*(?:(?:please|now|next|then|also|first|and|so|ok(?:ay)?|great|thanks)[, ]+)*(?:give|send|share|tell|type|enter|provide|confirm|let me know|i(?:['\u2019]?ll| will)? (?:also |still )?need|can|could)\b/i;

/* The last question, with the list under it: "Can you send me these?\n- routing number". */
function lastQuestion(message: string): string | undefined {
  const sentences = message.split(SENTENCE_END).filter((sentence) => sentence.trim());
  const at = sentences.map((sentence) => IS_QUESTION.test(sentence.trim())).lastIndexOf(true);
  if (at < 0) return undefined;
  const list = sentences.slice(at + 1);
  const end = list.findIndex((sentence) => !LIST_ITEM.test(sentence));
  return [sentences[at], ...(end < 0 ? list : list.slice(0, end))].join("\n");
}

/*
 * Cade's message as the label text for the reply to it: whole, with its question
 * last, next to the reply. An explanation after the question must not push it
 * out of reach.
 */
export function replyContext(message: string): string {
  const question = lastQuestion(message);
  return !question || message.trimEnd().endsWith(question) ? message : `${message}\n${question}`;
}

const NUMBER = String.raw`\b(?:account|acct|routing)(?:\s+(?:and|or|&)\s+(?:account|acct|routing))?[*_]*\s*(?:numbers?\b|nos?\b|#)`;
const ASKS_ACCOUNT = [
  new RegExp(NUMBER, "i"),
  /\bwhich (?:\w+ ){0,2}(?:account|acct)\b/i,
  /\bwhere\b.*\bdirect deposit\b/i,
];
/* The number is known: "account number [ACCT-1]", "account number ending in 4455". */
const NAMES_ACCOUNT = new RegExp(`${NUMBER}[^\\S\\n]*(?:\\[|\\d|ending)`, "i");
/* The question's own object is something else: "How much …", "What interest did …", "What's the total …". */
const OTHER_OBJECT = new RegExp(
  String.raw`\bhow (?:much|many|long|large|big|high)\b|\b(?:what|which)(?:['\u2019]s)?\s+(?:(?!account|acct|routing)[\w'\u2019]+\s+){0,4}?` +
    `(?:${[...MONEY_WORDS, ...OTHER_FIELD_LABELS, "year", "share", "percentage", "percent"].join("|")})(?![-\\w])`,
  "i",
);
/* "Which account was it, and what was the amount?" asks two things. */
const CLAUSES =
  /(?:,|;|\s+and)\s+(?=(?:and\s+)?(?:what|which|how|where|when|is|are|was|did|do)\b)/i;

/*
 * How far a question asks for an account number: `asks` when that is what it
 * wants; `mentions` when it names an account it already has, or wants another
 * thing as well, so an amount is as likely an answer.
 */
export function accountQuestion(message: string): "asks" | "mentions" | undefined {
  const question = lastQuestion(message);
  const sentences = message.split(SENTENCE_END).filter((sentence) => sentence.trim());
  const requests = sentences.filter((sentence) => IS_REQUEST.test(sentence));
  const asked = question ? [question] : requests.length ? requests : sentences.slice(-1);
  const clauses = asked.flatMap((sentence) => sentence.split(CLAUSES));
  const other = clauses.filter((clause) => OTHER_OBJECT.test(clause));
  const wants = clauses.filter(
    (clause) => !other.includes(clause) && ASKS_ACCOUNT.some((pattern) => pattern.test(clause)),
  );
  if (wants.length === 0) return undefined;
  const open = wants.some((clause) => !NAMES_ACCOUNT.test(clause));
  return open && other.length === 0 ? "asks" : "mentions";
}
