import { labelFromPrint } from "./idFields";
import { FORM_WORDS, nameLabel } from "./nameLabels";
import { beforeTrade, coreOf, hasEnding, isSure } from "./orgEndings";
import { isBusiness, isPerson, type Person, personAt } from "./people";
import { isState } from "./placeWords";
import { fold, isEveryday, isEverydayText, isGiven, isOwnText, isOwnWord } from "./words";

/*
 * What the name of an employer, a payer or a school looks like, and what only looks
 * like one: a public body, a kind of company, a security that someone holds.
 */

/* "Single-Member LLC", "S Corporation", "California LLC": a kind of company and none by name. */
const KIND =
  /^(?:the |an? |your |my |our |other |each |any )?(?:single|multi|multiple|member|managed|domestic|foreign|disregarded|small|business|publicly|traded|qualified|professional|personal|service|nonprofit|exempt|parent|holding|controlled|limited|general|partnership|family|living|trust|revocable|irrevocable|grantor|estate|charitable|private|public|state|national|federal|local|community|savings|commercial|foreign|investment|insurance|mortgage|finance|title|escrow|law|medical|commission|department|agency|authority|board|bureau|administration|district|office|division|development|[sc]|[ /-]|and|or|of|for)+$/i;
/*
 * "LLC", "S corporation": what a business is, and not what it is called. Nor is the end
 * of a public body that a scan parted: "Texas Workforce    Commission".
 */
export const isKindOnly = (text: string) => KIND.test(coreOf(text)) || hasEnding(coreOf(text));

/*
 * Whether a phrase with such an ending names one company: not a kind of company, and
 * after an ending that is also a word ("Company", "Bank") not everyday words alone. By
 * what it does it is a company only with a word of its own: "Alder Dental", and not
 * "Health Insurance", "Payoff of First Mortgage" or, for the letters, "PTEP Group".
 */
/* Two words before one of these are a name, whatever words they are: "First Republic Bank". */
const PLACE =
  /^(?!.* of )\S+ .*\S+ (?:bank|credit union|college|university|hospital|academy|clinic)$/iu;
const LETTERS = /(?<!\p{L})\p{Lu}{2,5}(?!\p{L})/gu;
export function isCompany(text: string): boolean {
  const core = coreOf(text);
  if (isKindOnly(text) || isState(core) || fold(core).length < 2) return false;
  if (isSure(text) || PLACE.test(text)) return true;
  const trader = beforeTrade(text);
  if (trader && / (?:of|for|the) /.test(trader)) return false;
  const own = trader && /\p{Ll}/u.test(text) ? trader.replace(LETTERS, "") : (trader ?? core);
  return !isEverydayText(own.replace(/[^\p{L}' -]/gu, "").trim());
}

/* Words of our own alone: "Overnight Mail", "Rental Property", but not "Better Home Loans". */
export const isHeading = (text: string) =>
  isOwnText(text) && !hasEnding(text) && beforeTrade(text) === undefined;

/*
 * Bodies whose name decides the tax, and which are nobody's employer in particular:
 * interest of the US Treasury is free of state tax, a state's bond may be free of
 * both, a state's refund or unemployment pay is taxed by who paid it. A state alone is one.
 */
const PUBLIC =
  /(?<!\p{L})(?:(?:u\.? ?s\.?|united states|federal) (?:treasury|government|savings bonds?|dept|department|postal|office|army|navy|air force|marine|coast guard|district court)|treasury ?direct|(?:department|dept\.?|bureau|board|office|division|secretary) of|internal revenue|irs|social security|ssa|railroad retirement|new york state(?! \p{L})|veterans? affairs|medicare|medicaid|medi-cal|opm|dfas|defense finance|fema|state of|commonwealth of|(?:city|town|village|borough|county|township|port|territory|government)(?: and county)? of|district of columbia|franchise tax|ftb|employment (?:development|security|department|commission)|job service|lottery|permanent fund|edd|workforce|unemployment|comptroller|state (?:treasurer|controller|comptroller|disbursement|revenue|tax|department|office|labor)|revenue (?:office|service|department|division|agency)|(?:tax|taxation|revenue|labor) (?:commission|division|department|bureau|agency|assessor|collector)|county (?:tax|treasurer|assessor|collector|clerk)|healthcare\.gov|obamacare|affordable care act|aca|covered california|marketplace|municipal|muni|housing (?:authority|finance)|(?:transit|transportation|water|power|port|airport|turnpike|redevelopment|development|finance|public|utility|facilities) (?:authority|agency|district)|(?:school|water|utility|irrigation|sanitation|sewer|fire|hospital|community college|improvement) district|federal reserve|fdic|pension benefit guaranty)(?!\p{L})|^(?!st\.? |saint |.* of ).*\p{L}(?: county| parish| township)$/iu;
export const isPublicBody = (text: string) => PUBLIC.test(text) || isState(text);
/* "Virginia" may be who is meant, and "Ma". */
const isStateName = (text: string) => text.length > 2 && isState(text) && !isGiven(fold(text));
/* "Georgia Department of Revenue", "New York State Income Tax": a state with what of it pays or is paid, and not "Georgia Department: Sales". */
const OF_STATE =
  /^((?:(?:new|north|south|west|rhode) )?\p{L}+) (?:state )?(?:(?:dep(?:artmen)?t|division|board|bureau|office|secretary|commission(?:er)?|treasur(?:y|er)|comptroller|controller|lottery|municipal|(?:un)?employment|workforce|franchise|revenue|disbursement|child support|dmv|refund)(?!\p{L}|:)|(?:(?:income|estimated|sales|property|withholding) )?tax(?:es)?(?!\p{L}| (?:id|year)))/iu;
const FIRM_AFTER =
  /^ (?!(?:of|for|building|use|hours?|address|closed|visit)(?!\p{L}))\p{Lu}\p{L}/iu;
/* Whether a text begins with one, or with "Railroad Retirement Board". "Edd" is a first name too. */
export function startsPublic(text: string): boolean {
  const body = PUBLIC.exec(text);
  const [own, state] = OF_STATE.exec(text) ?? ["", ""];
  /* "Virginia Office Supply" is a firm. */
  const isFirm = / office$/i.test(own) && FIRM_AFTER.test(text.slice(own.length));
  return (isState(state) && !isFirm) || (body?.index === 0 && body[0].length > 5);
}
/* Whether what reads as a name is a state or one of those: "Ohio Lottery". Nobody is called "New York …". */
export const isPublicAt = (src: string, { words }: Person) =>
  words.length > 0 &&
  (startsPublic(src.slice(words[0].start, words[0].start + 60)) ||
    isStateName(`${words[0].text} ${words[1]?.text ?? ""}`.trim()));

/*
 * A line of a form or of a statement that is no name: "5 Medicare wages and tips",
 * "$ 1,200.00", "Provider's address". A company can be called by any word but these.
 */
const NO_NAME =
  /(?<!\p{L})(?:nos?\.|#|numbers?|address|names?|tins?|rtn|ssn|f?ein|itin|forms?|copy|dates?|box|checkbox|notices?|instructions|income|wages|amounts?|withheld|distributions?|signature|occupation|relationship|telephone|phone|zip|batch|file|filing|recipients?|payers?|payees?|taxpayers?|employees?|beneficiary|statement|page|total|site|director|reported|subtotal|corrected|void|omb|winnings|proceeds|dividends?|category|etc|see|check if)(?!\p{L})/iu;
/* A word that a label has and a name has not. */
export const saysLabel = (text: string) =>
  NO_NAME.test(text) || nameLabel(labelFromPrint(text)) !== undefined;
export function isLabelWords(text: string): boolean {
  if (isSure(text)) return false;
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
