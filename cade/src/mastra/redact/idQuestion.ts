import { ID_LABELS, MONEY_WORDS, OTHER_FIELD_LABELS } from "./idLabels";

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

const BANK =
  /\b(?:accounts?|accts?|a\/c|routing|rtn|aba|deposit|checking|savings|bank(?:ing)?)(?![a-z])/i;
/* Whether a text is about a bank account at all. */
export const aboutBank = (text: string) => BANK.test(text);

const AGAIN =
  /\b(?:digits?|(?:double[- ]?|re-?)check|check (?:it|that|the number)|verify|re-?enter)(?![a-z])/i;
const OTHER_NUMBER = new RegExp(
  `\\b(?:${[...MONEY_WORDS, ...OTHER_FIELD_LABELS, "cell", "contact", "birth", "birthday", "dob", "dates?", "licen[sc]e", "amounts", "payments?", "estimated?s?", "premiums?", "deposits", "donations?", "quarter(?:s|ly)?", "years?"].join("|")})(?![a-z])`,
  "i",
);
const NUMBER = String.raw`\b(?:account|acct|routing)(?:\s+(?:and|or|&)\s+(?:account|acct|routing))?[*_]*\s*(?:numbers?\b|nos?\b|#)`;

/*
 * "That number doesn't look complete. Can you double-check it?": which number,
 * only an earlier message says. The sentence before can say that it is a phone
 * number; "It would delay your refund payment" after it says nothing.
 */
const ACCOUNT_NUMBER = new RegExp(NUMBER, "i");
export const asksAgain = (message: string) =>
  sentencesOf(message).some((sentence, index, all) => {
    const near = `${all[index - 1] ?? ""} ${sentence}`;
    return AGAIN.test(sentence) && (ACCOUNT_NUMBER.test(near) || !OTHER_NUMBER.test(near));
  });

/* Not a number Cade already has: "account number [ACCT-1]", "account number ending in 4455". */
const ASKS_ACCOUNT = [
  new RegExp(`${NUMBER}(?!\\s*(?:is\\s+)?(?:\\[|\\d|ending))`, "i"),
  /\bwhich (?:\w+ ){0,2}(?:account|acct)\b/i,
  /\bwhere\b.{0,80}\bdirect deposit\b/i,
  /* "What are your bank details?", but not "What do your bank details show as the balance?" */
  new RegExp(
    `\\b(?:bank(?: account)?|direct deposit) (?:details|info(?:rmation)?)\\b(?!.*\\b(?:${MONEY_WORDS.join("|")})\\b)`,
    "i",
  ),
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

const ASKS_IDENTIFIER = [
  new RegExp(
    `\\b(?:(?:${ID_LABELS.numbered.join("|")})(?: (?:numbers?|nos?|ids?)\\b| ?#)|${ID_LABELS.alone.join("|")})(?!\\s*(?:is\\s+)?\\[)`,
    "i",
  ),
];

/*
 * Whether a message asks for a number: its last question does, or some
 * question, request or list item does and none asks for anything else.
 */
function asksFor(message: string, wanted: RegExp[]): boolean {
  const asked = sentencesOf(message)
    .filter((each) => IS_QUESTION.test(each) || IS_REQUEST.test(each) || IS_LIST_ITEM.test(each))
    .flatMap((each) => each.split(CLAUSES));
  const other = (clause: string) => ASKS_OTHER.test(clause);
  /* "What premium does policy number …" asks for the premium, "What's the control number in box d" for the number. */
  const wants = (clause: string) =>
    wanted.some((pattern) => {
      const at = clause.search(pattern);
      return at >= 0 && !other(clause.slice(0, at));
    });
  const last = asked.filter((clause) => IS_QUESTION.test(clause)).at(-1);
  return (
    (!!last && wants(last)) ||
    (asked.some(wants) && !asked.some((clause) => other(clause) && !wants(clause)))
  );
}
export const asksForAccount = (message: string) => asksFor(message, ASKS_ACCOUNT);
/* Whether digits in groups may answer it: "What's your account info?", "Can you double-check that number?" */
export const takesAccount = (message: string) =>
  asksAgain(message) || /\baccount (?:details|info(?:rmation)?)\b/i.test(message);
export const asksForIdentifier = (message: string) => asksFor(message, ASKS_IDENTIFIER);

/*
 * Whether a message asks for something with a form of its own (a phone number, a
 * date), among whatever else it asks: an amount in the reply cannot be taken for
 * it. A second question may say only "it": "That phone number has 11 digits. Can
 * you double-check it?"
 */
const AGAIN_IT = /\b(?:it|that|this|the (?:full|whole|complete|right|correct|year|month|day))\b/i;
function asksAmongOthers(message: string, wanted: RegExp): boolean {
  return sentencesOf(message).some((sentence, index, all) => {
    const asks = IS_QUESTION.test(sentence) || IS_REQUEST.test(sentence);
    if ((asks || IS_LIST_ITEM.test(sentence)) && wanted.test(sentence)) return true;
    return asks && AGAIN_IT.test(sentence) && wanted.test(all[index - 1] ?? "");
  });
}
/* Not one Cade already has: "your phone number [PHONE-1]". */
const ASKS_PHONE =
  /\b(?:(?:tele|cell)?phones?|mobile|cell|fax|(?:contact|daytime) number)\b(?! bills?| expenses?| costs?| plans?)(?!(?: numbers?)?\s*(?:is\s+)?\[)/i;
export const asksForPhone = (message: string) => asksAmongOthers(message, ASKS_PHONE);
const ASKS_BIRTH_DATE =
  /\b(?:d\.?o\.?b\b|dates? of birth|birth ?dates?|birthdays?|born)\b(?!\s*(?:is\s+)?\[)/i;
export const asksForBirthDate = (message: string) => asksAmongOthers(message, ASKS_BIRTH_DATE);
