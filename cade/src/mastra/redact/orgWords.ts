import { labelFromPrint } from "./idFields";
import { FORM_WORDS, nameLabel } from "./nameLabels";
import { isBusiness, isPerson, personAt } from "./people";
import { fold, isEveryday, isEverydayText, isGiven, isOwnWord } from "./words";

/*
 * What the name of an employer, a payer or a school looks like, and what only looks
 * like one: a public body, a kind of company, a security that someone holds.
 */

/* What closes the name of a company. In small letters they are words: "a limited partner", "our corporation". */
const SHORT =
  "LLC|L\\.L\\.C|LLP|L\\.L\\.P|LLLP|PLLC|P\\.L\\.L\\.C|LP|L\\.P|Inc|INC|Incorporated|INCORPORATED|Corp|CORP|Ltd|LTD|N\\.A|FSB|F\\.S\\.B|& CO";
const LONG =
  "Company|COMPANY|Corporation|CORPORATION|Limited|LIMITED|Bank|BANK|Credit Union|CREDIT UNION|Trust|TRUST|Partners|PARTNERS|Associates|ASSOCIATES|University|UNIVERSITY|College|COLLEGE|Hospital|HOSPITAL|Foundation|FOUNDATION|Academy|ACADEMY|Institute|INSTITUTE|School|SCHOOL|Church|CHURCH" +
  "|Preschool|PRESCHOOL|Daycare|DAYCARE|Day Care|DAY CARE|Childcare|CHILDCARE|(?:Child ?Care|Learning) Center|(?:CHILD ?CARE|LEARNING) CENTER|Montessori|MONTESSORI|Kindergarten|KINDERGARTEN";
const END = "(?![\\p{L}\\p{M}\\d'\u2019-])";
/* A period belongs to "Inc." and "Co.", and ends the sentence after "Academy". */
const CLOSE = `(?:(?:${SHORT}|Co)${END}\\.?|(?:${LONG}|NA)${END})`;
/*
 * A word of a name, or what joins two: "Front Range Title & Escrow", "Bank of the West".
 * A period after a long word ends a sentence, and one after "St" does not.
 */
const WORD =
  "(?:(?!W-?2|W-?9|K-?1|Form)\\p{Lu}(?:[\\p{L}\\p{M}\\d'\u2019&]|-(?=\\p{L})|\\.(?=\\S))*(?:(?<=(?<!\\p{L})(?:\\p{L}{1,3}|Bros|Assn|Intl|Natl))\\.)?|\\d{1,3}(?:st|nd|rd|th)?)";
const JOIN = "(?:&|and|of|the|for|de|la|del)";
/* The whole name: up to eight words and one ending or more, "Charles Schwab & Co., Inc." */
export const COMPANY = new RegExp(
  `(?<![\\p{L}\\p{M}\\d'\u2019&-]|\\d[.,])(?:${WORD},? (?:${JOIN} ){0,2}){1,8}?${CLOSE}(?:,? (?:& )?${CLOSE})*`,
  "gu",
);
/* Here the word that says what it is stands first: "Bank of America", "University of Texas at Austin". */
export const OF_PLACE = new RegExp(
  `(?<![\\p{L}\\p{M}\\d'\u2019&-])(?:University|UNIVERSITY|College|COLLEGE|Bank|BANK|Institute|INSTITUTE|Church|CHURCH) (?:of|OF) (?:(?:[Tt]he|THE) )?${WORD}(?: (?:(?:at|of|and|AT|OF|AND|&) )?${WORD}){0,3}`,
  "gu",
);
const ENDING = new RegExp(`(?:,? *(?:& )?${CLOSE})+$`, "u");
/* The same as single words in small letters, as a slug has them. */
export const ENDING_WORDS = new Set(
  `llc llp lllp pllc lp inc incorporated corp corporation ltd limited co company na fsb bank trust
  partners associates university college hospital foundation academy institute school church
  preschool daycare childcare montessori kindergarten`.split(/\s+/),
);
/* The same right after a name that is known: ", Inc.", or "-inc" in a slug. */
export const ENDING_AFTER = new RegExp(
  `^(?:(?:,? *(?:& )?${CLOSE})+|(?:-(?:${[...ENDING_WORDS].join("|")}|credit-union|n-a))+(?![a-z0-9]))`,
  "u",
);
const SURE_ENDING = new RegExp(`(?:^|[ ,])(?:${SHORT})\\.?$`, "u");
export const hasEnding = (text: string) => ENDING.test(text.trim());

/* The words before the ending, with no "The" in front. */
export const coreOf = (text: string) =>
  text.trim().replace(ENDING, "").replace(/^the /i, "").trim() || text.trim();

/* "Single-Member LLC", "S Corporation", "California LLC": a kind of company and none by name. */
const KIND =
  /^(?:the |an? |your |my |our |other |each |any )?(?:single|multi|multiple|member|managed|domestic|foreign|disregarded|small|business|publicly|traded|qualified|professional|personal|service|nonprofit|exempt|parent|holding|controlled|limited|general|partnership|family|living|trust|revocable|irrevocable|grantor|estate|charitable|private|public|state|national|federal|local|community|savings|commercial|foreign|investment|insurance|mortgage|finance|title|escrow|law|medical|commission|department|agency|authority|board|bureau|administration|district|office|division|development|[sc]|[ /-]|and|or|of|for)+$/i;
const STATE_NAME =
  /^(?:alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|ohio|oklahoma|oregon|pennsylvania|tennessee|texas|utah|vermont|virginia|washington|wisconsin|wyoming)$/i;
export const isState = (text: string) => STATE_NAME.test(text);
/*
 * "LLC", "S corporation": what a business is, and not what it is called. Nor is the end
 * of a public body that a scan parted: "Texas Workforce    Commission".
 */
export const isKindOnly = (text: string) =>
  KIND.test(coreOf(text)) || !/\p{L}{2}/u.test(text.trim().replace(ENDING, ""));

/*
 * Whether a phrase with such an ending names one company: not a kind of company, and
 * after an ending that is also a word ("Company", "Bank") not everyday words alone.
 */
export function isCompany(text: string): boolean {
  const core = coreOf(text);
  if (isKindOnly(text) || isState(core) || fold(core).length < 2) return false;
  return (
    SURE_ENDING.test(text.replace(/\.$/, "")) || !isEverydayText(core.replace(/[^\p{L}' -]/gu, ""))
  );
}

/*
 * Bodies whose name decides the tax, and which are nobody's employer in particular:
 * interest of the US Treasury is free of state tax, a state's bond may be free of
 * both, a state's refund or unemployment pay is taxed by who paid it.
 */
const PUBLIC =
  /(?<!\p{L})(?:(?:u\.? ?s\.?|united states|federal) (?:treasury|government|savings bonds?|dept|department|postal|office|army|navy|air force|marine|coast guard|district court)|treasury ?direct|(?:department|dept\.?|bureau|board|office|division|secretary) of|internal revenue|irs|social security|ssa|railroad retirement|veterans? affairs|medicare|medicaid|medi-cal|opm|dfas|defense finance|fema|state of|commonwealth of|(?:city|town|village|borough|county|township|port|territory|government)(?: and county)? of|district of columbia|franchise tax|ftb|employment (?:development|security)|edd|workforce|unemployment|comptroller|state (?:treasurer|controller|comptroller|disbursement|revenue|tax|department|office|labor)|revenue (?:office|service|department|division|agency)|(?:tax|taxation|revenue|labor) (?:commission|division|department|bureau|agency)|healthcare\.gov|obamacare|affordable care act|aca|covered california|marketplace|municipal|muni|housing (?:authority|finance)|(?:transit|transportation|water|power|port|airport|turnpike|redevelopment|development|finance|public|utility|facilities) (?:authority|agency|district)|(?:school|water|utility|irrigation|sanitation|sewer|fire|hospital|community college|improvement) district|federal reserve|fdic|pension benefit guaranty)(?!\p{L})|\p{L}(?: county| parish| township)$/iu;
export const isPublicBody = (text: string) => PUBLIC.test(text);

/*
 * A line of a form or of a statement that is no name: "5 Medicare wages and tips",
 * "$ 1,200.00", "Provider's address". A company can be called by any word but these.
 */
const NO_NAME =
  /(?<!\p{L})(?:nos?\.|#|numbers?|address|names?|tins?|rtn|ssn|f?ein|itin|forms?|copy|dates?|box|checkbox|notices?|instructions|income|wages|amounts?|withheld|distributions?|signature|occupation|relationship|telephone|phone|zip|file|filing|recipients?|payers?|payees?|taxpayers?|employees?|beneficiary|statement|page|total|site|director|reported|subtotal|corrected|void|omb|winnings|proceeds|dividends?|category|etc|see|check if)(?!\p{L})/iu;
/* A word that a label has and a name has not. */
export const saysLabel = (text: string) =>
  NO_NAME.test(text) || nameLabel(labelFromPrint(text)) !== undefined;
export function isLabelWords(text: string): boolean {
  if (SURE_ENDING.test(text.replace(/\.$/, ""))) return false;
  if (saysLabel(text)) return true;
  const words = text.match(/\p{L}[\p{L}'\u2019]*/gu) ?? [];
  /* "Beacon Education Loan Services": it begins with a word that no form prints. */
  const first = fold(words[0] ?? "");
  if (first && !FORM_WORDS.has(first) && !isEveryday(first) && !isOwnWord(first)) return false;
  const form = words.filter((word) => FORM_WORDS.has(fold(word))).length;
  return words.length === 0 || (form / words.length > 0.6 && !hasEnding(text));
}
export const isLabelText = (text: string) =>
  /^\(?(?:\d{1,2}[a-z]?|[A-Z]\d{1,2})\)? \D|^\([a-z]\) |^Part [IVX]+$|^Column$|:$|\$|\d[\d,]*\.\d{2}(?!\d)|^\W*$/.test(
    text,
  ) || isLabelWords(text);

/* "Dana Whitfield", "WHITFIELD, DANA R": a landlord or a payer can be a person (names.ts). */
export const isPersonName = (text: string) => {
  const person = personAt(text, 0);
  if (isBusiness(text) || person.end < text.length || person.words.length === 0) return false;
  const [, second] = person.words;
  return isPerson(person) || (/^\S+,/.test(text) && !!second && isGiven(second.key));
};

/* What is said in place of a name. */
export const NO_ANSWER =
  /^(?:yes|no|none|nope|not|n\/?a|i|we|my|the same|same|unemployed|retired|self|don['\u2019]?t|do|did|both|it|a|an|still|never)\b/i;
