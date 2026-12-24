/*
 * The words that a business is called by, in one list, and the patterns made of them:
 * how the name of a company stands in a text. No other rule keeps a list of its own.
 */

/* Only a company has these. */
const LEGAL =
  "llc|l.l.c|llp|l.l.p|lllp|pllc|p.l.l.c|lp|l.p|inc|incorporated|corp|ltd|plc|ulc|p.c|n.a|fsb|f.s.b";
/* What a house is. In short it is known without: "Pinnacle Bank" is Pinnacle. */
const HOUSES =
  "company|corporation|limited|bank|credit union|trust|partners|associates|university|college|hospital|foundation|academy|institute|school|church|preschool|daycare|day care|childcare|child care|learning center|montessori|kindergarten";
/* What it does. That is part of the name: "Alder Services" and "Alder Holdings" are two. */
const TRADES =
  "advisers|advisors|agency|airlines|association|brokerage|capital|center|centre|clinic|construction|consultants|consulting|dental|dentistry|electric|energy|engineering|enterprises|escrow|farms|financial|foods|group|health|healthcare|holdings|industries|insurance|investments|laboratories|labs|landscaping|lending|loans|logistics|management|manufacturing|markets|medical|minerals|ministries|mortgage|motors|nursery|orthodontics|pediatrics|pharmacy|plumbing|properties|realty|rescue|roofing|securities|services|society|solutions|staffing|studio|studios|systems|technologies|technology|ventures";
/* These stand in such names and close none. */
const OTHERS =
  "co|banking|lottery|market|union|fund|funds|partnership|service|title|department|office|commission|authority|district|bureau|board|city|county|state|store|stores|restaurant|cafe|research|payroll|program|plan|international|global|national|federal|american|united";

const escaped = (list: string) => list.replaceAll(".", "\\.");
/* In any case: whether a text speaks of a business. */
export const BUSINESS = escaped(`${LEGAL}|${HOUSES}|${TRADES}|${OTHERS}`);
/* What makes a company of a phrase with a place's name in it: "Main Street Capital", "State Street Bank". */
export const COMPANY_AFTER = escaped(
  `${LEGAL}|${HOUSES}|${TRADES}|fund|funds|credit|global|journal|etf|spdr`,
);
/* What ends a company's name and no city's or street's: "ACME CORP, CA 94500". */
export const CORPORATE = new RegExp(
  `^(?:${escaped(LEGAL)}|co|pc|corporation|holdings|partners)$`,
  "i",
);

/* "Bank" and "BANK". In small letters they are words: "a limited partner", "our corporation". */
const written = (list: string) =>
  escaped(list)
    .split("|")
    .flatMap((word) => [
      word.replace(/(?<=^| )[a-z]/g, (letter) => letter.toUpperCase()),
      word.toUpperCase(),
    ])
    .join("|");
const END = "(?![\\p{L}\\p{M}\\d'\u2019-])";
/* "Acme llc", as people type it. A period belongs to "Inc.", and ends the sentence after "Academy". */
const LEGAL_END = `(?:& CO|${written(LEGAL)}|llc|inc|ltd)${END}\\.?`;
const HOUSE_END = `(?:Co${END}\\.?|(?:${written(HOUSES)}|NA)${END})`;
const CLOSE = `(?:${LEGAL_END}|${HOUSE_END})`;
/*
 * A word of a name, or what joins two: "Front Range Title & Escrow", "Bank of the West".
 * A period after a long word ends a sentence, and one after "St" does not.
 */
const WORD =
  "(?:(?!W-?2|W-?9|K-?1|Form)\\p{Lu}(?:[\\p{L}\\p{M}\\d'\u2019&]|-(?=\\p{L})|\\.(?=\\S))*(?:(?<=(?<!\\p{L})(?:\\p{L}{1,3}|Bros|Assn|Intl|Natl))\\.)?|\\d{1,3}(?:st|nd|rd|th)?)";
const JOIN = "(?:&|and|of|the|for|de|la|del)";
/*
 * A trade closes no name that goes on to a later ending, "Hill Country Energy Raters LLC",
 * nor a fund's, "Emerging Markets Index Fund".
 */
const LATER = `(?: ${WORD}){0,2},? (?:${CLOSE}|(?:${written(`${TRADES}|fund|funds|index|portfolio|etf|shares`)})${END})`;
const TRADE_END = `(?:${written(TRADES)})${END}(?!${LATER})`;
/* The whole name: up to eight words and one ending or more, "Charles Schwab & Co., Inc." */
export const COMPANY = new RegExp(
  `(?<![\\p{L}\\p{M}\\d'\u2019&-]|\\d[.,])(?:${WORD},? (?:${JOIN} ){0,2}){1,8}?(?:${CLOSE}|${TRADE_END})(?:,? (?:& )?${CLOSE})*`,
  "gu",
);
/* A quick look before the slow one. */
export const MAY_END = new RegExp(`\\b(?:${escaped(`${LEGAL}|${HOUSES}|${TRADES}`)}|co)\\b`, "i");
/* Here the word that says what it is stands first: "Bank of America", "University of Texas at Austin". */
export const OF_PLACE = new RegExp(
  `(?<![\\p{L}\\p{M}\\d'\u2019&-])(?:${written("university|college|bank|institute|church")}) (?:of|OF) (?:(?:[Tt]he|THE) )?${WORD}(?: (?:(?:at|of|and|AT|OF|AND|&) )?${WORD}){0,3}`,
  "gu",
);

const ENDING = new RegExp(`(?:,? *(?:& )?${CLOSE})+$`, "u");
export const hasEnding = (text: string) => ENDING.test(text.trim());
/* The words before the ending, with no "The" in front. */
export const coreOf = (text: string) =>
  text.trim().replace(ENDING, "").replace(/^the /i, "").trim() || text.trim();
const SURE_ENDING = new RegExp(`(?:^|[ ,])${LEGAL_END}$`, "u");
/* Whether it ends as nothing but a company does, "Best Buy, Inc." */
export const isSure = (text: string) => SURE_ENDING.test(text);
const TRADE_LAST = new RegExp(` (?:${written(TRADES)})$`, "u");
/* What stands before the trade that it ends in: "Alder" of "Alder Dental". */
export const beforeTrade = (text: string) =>
  TRADE_LAST.test(text) ? text.replace(TRADE_LAST, "") : undefined;

/* The same in small letters, as `wordsOf` (knownOrgs.ts) leaves them and as a slug has them. */
export const ENDING_WORDS = new Set(`${LEGAL}|${HOUSES}|co|na`.split("|"));
/* The same right after a name that is known: ", Inc.", or "-inc" in a slug. */
const SLUGS = [...ENDING_WORDS, "n a"]
  .map((words) => escaped(words).replaceAll(" ", "-"))
  .join("|");
export const ENDING_AFTER = new RegExp(
  `^(?:(?:,? *(?:& )?${CLOSE})+|(?:-(?:${SLUGS}))+(?![a-z0-9]))`,
  "u",
);
