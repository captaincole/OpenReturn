/*
 * The words that say a name stands here, as data, and the ones that say it does
 * not. Merged from the label lists of an earlier redaction tool for tax forms and
 * from what W-2s, 1099s, 1098s, K-1s and statements print. All are lower case and
 * have no apostrophes, as labelFromPrint and labelFromKey leave them.
 */

/* Who a form names. A person, as a rule. */
const PERSON =
  "taxpayer|employee|recipient|borrower|student|transferor|debtor|beneficiary|spouse|partner|shareholder|insured|donor|winner|preparer|designee|holder|owner|participant|payee|claimant|individual|dependent|child|children|seller|buyer|patient|annuitant|guarantor|decedent|representative|executive|contact|person|policyholder|member|customer|client|applicant|tenant|executor|guardian|parent|father|mother|witness|signer|subscriber|party|advisor|adviser|cardholder|grantor|lessor|lessee|purchaser|supervisor|physician|attending|resident|homeowner|estimator|technician|notary";
/* A business, as a rule. */
const BUSINESS =
  "payer|payor|employer|lender|filer|creditor|partnership|corporation|cooperative|issuer|insurer|business|firm|trade|donee|bank|servicer|institution|school|college|university|trustee|custodian|provider|vendor|company|organization|charity|plan|fund|trust|estate|entity|agency|facility|landlord|contractor|merchant|requester|broker|brokerage|administrator|settlement agent|marketplace assigned issuer";

/* The same as people say it, "who is your employer". "Plan" and "fund" are the names of other things there. */
export const FIRM =
  "employer|company|business|bank|payer|payor|lender|firm|school|college|university|provider|daycare|preschool|broker|brokerage|charity|organization|institution|servicer|landlord";

/* Things that have a name and are no one: "form name", "name of locality". */
const THING =
  "form|file|document|locality|city|state|county|country|town|street|project|property|security|stock|ticker|symbol|user|field|vessel|vehicle|product|activity|tool|skill|key|column|sheet|box|line|table|model|test|display|code|credit|program";

/* Each party that is one word. */
export const PARTIES = `${PERSON}|${BUSINESS}`.split("|").filter((party) => !party.includes(" "));

const words = (list: string) => `(?:${list})s*`;
const NOBODY = new RegExp(
  /* "Tax classification of the entity/individual whose name is entered on line 1" */
  `\\bclassification\\b|\\b(?:${THING}) names?\\b|\\bnames? of (?:the |each |a )?(?:\\w+ )?(?:${THING})\\b`,
);
const FIRST_LAST =
  /\b(?:first|last|middle|full|legal|maiden|given|family|sur|birth|former|prior|previous) ?names?\b|\bname (?:first|last|middle|suffix|at birth)\b/;
const PARTY_NAME = (party: string) =>
  new RegExp(
    `\\b${words(party)} (?:\\w+ ){0,2}?names?\\b|\\bnames?(?: [\\w]+){0,9}? (?:of|for) (?:\\w+ ){0,3}?${words(party)}\\b`,
  );
const PERSON_NAME = PARTY_NAME(PERSON);
const BUSINESS_NAME = PARTY_NAME(BUSINESS);
/* "Name", "Name (as shown on your income tax return)", "Name(s) shown on Form 1040". */
const ANY_NAME = /^(?:type or print )?names?(?: s)?\b/;
const SIGNATURE = /\bsignatures?\b/;
/* A label that is only the party: "Account holder", "PAYER", "Your Account Executive". */
const LEAD =
  "(?:(?:your|primary|joint|account|tax matters|registered|contingent|care|the|responsible|property|legal|financial|real estate|co|emergency|authorized|household|plan) )*";
/* "Parent/Guardian" names one, and "Owner of Record", "Property owner or agent". */
const BARE_PERSON = new RegExp(
  `^${LEAD}(?:${words(PERSON)} )?${words(PERSON)}(?: of record| or .*)?$`,
);
const BARE_BUSINESS = new RegExp(`^${LEAD}${words(BUSINESS)}$`);
const ADDRESSED =
  /^(?:(?:(?:sold|bill|billed|ship|shipped|mail|mailed|issued|paid|payable|sent|make checks? payable) )?to|(?:donated|paid|received|prepared|submitted|signed|reviewed|approved) (?:by|from)|for|attn|attention|c o|dear|prepared for|pay to the order of|account of|re)$/;

export interface NameLabel {
  who: "person" | "business" | "either";
  /* The label says "name" or "signature". Else it only names a party, and what follows must look like a name. */
  said: boolean;
}

/*
 * What a label says of the value it stands at: "employees first name and initial
 * last name", "payers name street address city or town", "name". Undefined for
 * every other label. A label that names two parties goes by the one it is about:
 * the lender in "RECIPIENT'S/LENDER'S name", the borrower in "PAYER'S/BORROWER'S".
 */
export function nameLabel(printed: string): NameLabel | undefined {
  /* "Box 1. Name": labelFromPrint leaves the word before the number. */
  const label = printed.replace(/^(?:box|line|item) [a-z\d]{1,3} /, "");
  if (!label || label.split(" ").length > 40 || NOBODY.test(label)) return undefined;
  if (FIRST_LAST.test(label)) return { who: "person", said: true };
  const person = PERSON_NAME.test(label);
  const business = BUSINESS_NAME.test(label);
  if (person && business) {
    const borrower = /\b(?:borrower|debtor|transferor)s*\b/.test(label);
    return { who: borrower ? "person" : "business", said: true };
  }
  if (person || business) return { who: person ? "person" : "business", said: true };
  if (ANY_NAME.test(label)) return { who: "either", said: true };
  if (SIGNATURE.test(label) && label.split(" ").length <= 12) return { who: "person", said: true };
  if (BARE_PERSON.test(label)) return { who: "person", said: false };
  if (BARE_BUSINESS.test(label)) return { who: "business", said: false };
  return ADDRESSED.test(label) ? { who: "either", said: false } : undefined;
}

/*
 * What people say where a name was asked for and is none, "same as mine", and the words
 * that make a sentence of an answer, "why do you need it". One that is also a last name
 * ("He", "So") is in people.ts, STARTS: it depends on what follows.
 */
export const NO_NAME = new Set(
  `yes no yep yeah yup nope nah ok okay sure none nobody nothing neither both either each same mine
  yours hers his ours theirs me my myself her him us them their its the this that it she we you your our they
  all any at for from by with if when please i is was am are were be been being does did have
  has had can could would should must might not never mind hmm hang cannot what which who whose whom why where how
  there here these those also already still just only now later soon maybe unknown unsure idk tbd na
  skip pass next stop wait hi hello hey thanks thank sorry correct right wrong true false done ready
  attached uploaded above below blank different missing joint jointly single married unmarried divorced
  widowed separated deceased retired self spouse taxpayer husband wife son daughter child children kid
  kids family mother father mom dad parents brother sister baby twins one two three four five six of or but
  and because since like about than then too very everything something anything everyone somebody
  someone anyone whatever great perfect absolutely definitely exactly actually confirmed help cancel cut off out
  continue again today tomorrow yesterday spelled misspelled misspelt hyphenated`.split(/\s+/),
);

/* The words of the forms' own labels and boxes. A value with one of them is the next label, not a name. */
export const FORM_WORDS = new Set(
  `name names address addresses street city town state zip code country province county foreign postal
  number numbers date dates signature signatures signed title occupation wages wage tips compensation
  tax taxes taxable income amount amounts total totals gross net social security medicare withheld
  withholding federal local employer employers employee employees payer payers recipient recipients
  identification identifying taxpayer taxpayers spouse spouses id ssn tin ein itin pin instructions see
  form forms box boxes line lines checked if copy part section schedule account accounts phone
  telephone fax email relationship dependent dependents first last middle initial suffix suff the for to
  your you this is are not with from by in on at void corrected omb fein interest dividends distribution
  distributions benefits benefit payment payments premium coverage policy individual individuals covered
  mortgage principal property proceeds basis gain loss statement year period beginning ending balance
  value shares percent retirement sick statutory other nonqualified allocated same above below none
  various unknown yes no married single filing head household refund owed preparer preparers firm firms
  borrower borrowers lender lenders student students partner partners holder owner type status
  department treasury internal revenue service irs marketplace statements summary ptin efin nmls
  daytime sign here only rdp cusip description quantity lot patient guarantor subscriber annuitant
  executor guardian parent custodial noncustodial event apt dept fdic finra sipc
  frequency birthday age grade class gender nickname required optional`.split(/\s+/),
);
