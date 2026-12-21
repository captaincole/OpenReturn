import { MONEY_WORDS, OTHER_FIELD_LABELS } from "./idLabels";

/*
 * What Cade's last message asks for. A reply has no label of its own. A long
 * number in it is an account number whenever the message is about a bank
 * account (idAccounts.ts); a short one ("00456", "1250") is one only when the
 * message asks for the number itself, and that is what this file decides.
 */

/* Enough of a message to hold its questions; a runaway answer costs no more. */
const TAIL = 4000;
/* Where a sentence ends, also inside bold or quotes. The "1." of a list is no end. */
const SENTENCE_END = /[.?!](?![.?!])[*_"')\]]*(?=\s)/g;
const IS_QUESTION = /\?[*_"')\]]*$/;
const IS_LIST_ITEM = /^(?:[-*\u2022]|\d{1,2}[.)])\s/;
/* "Please share your account number.": a request with no question mark. */
const IS_REQUEST =
  /^\W*(?:(?:please|now|next|then|also|first|and|so|ok(?:ay)?|great|thanks)[, ]+)*(?:give|send|share|tell|type|enter|provide|confirm|let me know|i(?:['\u2019]?ll| will)? (?:also |still )?need|can|could)\b/i;

function sentencesOf(message: string): string[] {
  return message
    .slice(-TAIL)
    .split("\n")
    .flatMap((line) => {
      const out: string[] = [];
      let at = 0;
      for (const mark of line.matchAll(SENTENCE_END)) {
        if (/^\s*\d{1,2}\.$/.test(line.slice(0, mark.index + 1))) continue;
        const end = mark.index + mark[0].length;
        out.push(line.slice(at, end).trim());
        at = end;
      }
      return [...out, line.slice(at).trim()].filter(Boolean);
    });
}

/*
 * Cade's message as the label text for the reply to it, with its last question
 * at the end, next to the reply: an explanation after the question must not
 * push it out of reach.
 */
export function replyContext(message: string): string {
  const tail = message.slice(-TAIL).trimEnd();
  const question = sentencesOf(message)
    .filter((sentence) => IS_QUESTION.test(sentence))
    .at(-1);
  return !question || tail.endsWith(question) ? tail : `${tail}\n${question}`;
}

const BANK = /\b(?:accounts?|accts?|routing|direct deposit|checking|savings)\b/i;
/* Whether a message is about a bank account at all. */
export const aboutBank = (message: string) => BANK.test(message.slice(-TAIL));

const NUMBER = String.raw`\b(?:account|acct|routing)(?:\s+(?:and|or|&)\s+(?:account|acct|routing))?[*_]*\s*(?:numbers?\b|nos?\b|#)`;
/* Not a number Cade already has: "account number [ACCT-1]", "account number ending in 4455". */
const ASKS_ACCOUNT = [
  new RegExp(`${NUMBER}(?!\\s*(?:is\\s+)?(?:\\[|\\d|ending))`, "i"),
  /\bwhich (?:\w+ ){0,2}(?:account|acct)\b/i,
  /\bwhere\b.{0,80}\bdirect deposit\b/i,
];
/* Its object is something else: "How much …", "What interest did …", "What's the total …". */
const ASKS_OTHER = new RegExp(
  String.raw`\bhow (?:much|many|long|large|big|high)\b|\b(?:what|which)(?:['\u2019]s)?\s+(?:(?!account|acct|routing)[\w'\u2019]+\s+){0,4}?` +
    `(?:${[...MONEY_WORDS, ...OTHER_FIELD_LABELS, "year", "share", "percentage", "percent"].join("|")})(?![-\\w])`,
  "i",
);
/* "Which account was it, and what was the amount?" asks two things. */
const CLAUSES =
  /(?:[,;]|\sand)\s(?=\s*(?:and\s+)?(?:what|which|how|where|when|is|are|was|did|do)\b)/i;

/*
 * Whether a message asks for an account number: its last question does, or some
 * question, request or list item does and none asks for anything else.
 */
export function asksForAccount(message: string): boolean {
  const asked = sentencesOf(message)
    .filter((each) => IS_QUESTION.test(each) || IS_REQUEST.test(each) || IS_LIST_ITEM.test(each))
    .flatMap((each) => each.split(CLAUSES));
  const other = (clause: string) => ASKS_OTHER.test(clause);
  const account = (clause: string) =>
    !other(clause) && ASKS_ACCOUNT.some((pattern) => pattern.test(clause));
  const last = asked.filter((clause) => IS_QUESTION.test(clause)).at(-1);
  return (!!last && account(last)) || (asked.some(account) && !asked.some(other));
}
