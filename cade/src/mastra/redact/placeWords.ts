/*
 * The words an address is made of, as data, and how two spellings of one place
 * are compared. The rules that read them are in places.ts and knownPlaces.ts.
 */

const words = (list: string) => list.trim().split(/\s+/);
const setOf = (list: string) => new Set(words(list));

/*
 * The states and territories, with the first three digits of their ZIP codes. A
 * five-digit number after a state code is a ZIP code when it is one of that
 * state's: "CA 94607" and not "CA 85000", which is Arizona's and here an amount.
 */
const STATES: Record<string, [name: string, zips: string]> = {
  AL: ["Alabama", "350-369"],
  AK: ["Alaska", "995-999"],
  AZ: ["Arizona", "850-865"],
  AR: ["Arkansas", "716-729"],
  CA: ["California", "900-961"],
  CO: ["Colorado", "800-816"],
  CT: ["Connecticut", "060-069"],
  DE: ["Delaware", "197-199"],
  DC: ["District of Columbia", "200-205"],
  FL: ["Florida", "320-349"],
  GA: ["Georgia", "300-319 398-399"],
  HI: ["Hawaii", "967-968"],
  ID: ["Idaho", "832-838"],
  IL: ["Illinois", "600-629"],
  IN: ["Indiana", "460-479"],
  IA: ["Iowa", "500-528"],
  KS: ["Kansas", "660-679"],
  KY: ["Kentucky", "400-427"],
  LA: ["Louisiana", "700-714"],
  ME: ["Maine", "039-049"],
  MD: ["Maryland", "206-219"],
  MA: ["Massachusetts", "010-027 055-055"],
  MI: ["Michigan", "480-499"],
  MN: ["Minnesota", "550-567"],
  MS: ["Mississippi", "386-397"],
  MO: ["Missouri", "630-658"],
  MT: ["Montana", "590-599"],
  NE: ["Nebraska", "680-693"],
  NV: ["Nevada", "889-898"],
  NH: ["New Hampshire", "030-038"],
  NJ: ["New Jersey", "070-089"],
  NM: ["New Mexico", "870-884"],
  NY: ["New York", "005-005 063-063 100-149"],
  NC: ["North Carolina", "270-289"],
  ND: ["North Dakota", "580-588"],
  OH: ["Ohio", "430-459"],
  OK: ["Oklahoma", "730-749"],
  OR: ["Oregon", "970-979"],
  PA: ["Pennsylvania", "150-196"],
  RI: ["Rhode Island", "028-029"],
  SC: ["South Carolina", "290-299"],
  SD: ["South Dakota", "570-577"],
  TN: ["Tennessee", "370-385"],
  TX: ["Texas", "733-733 750-799 885-885"],
  UT: ["Utah", "840-847"],
  VT: ["Vermont", "050-059"],
  VA: ["Virginia", "201-201 220-246"],
  WA: ["Washington", "980-994"],
  WV: ["West Virginia", "247-268"],
  WI: ["Wisconsin", "530-549"],
  WY: ["Wyoming", "820-831"],
  PR: ["Puerto Rico", "006-009"],
  VI: ["Virgin Islands", "008-008"],
  GU: ["Guam", "969-969"],
  AS: ["American Samoa", "967-967"],
  MP: ["Northern Mariana Islands", "969-969"],
  /* Military and diplomatic mail: APO, FPO and DPO. */
  AA: ["Armed Forces Americas", "340-340"],
  AE: ["Armed Forces Europe", "090-099"],
  AP: ["Armed Forces Pacific", "962-966"],
};
export const STATE_CODES = Object.keys(STATES);
const CODE_OF = new Map(
  Object.entries(STATES).map(([code, [name]]) => [name.toLowerCase(), code] as const),
);
export const codeOf = (state: string) =>
  CODE_OF.get(state.toLowerCase()) ?? state.toUpperCase().replaceAll(".", "");
export function zipFits(state: string, zip: string): boolean {
  const start = zip.slice(0, 3);
  const ranges = STATES[codeOf(state)]?.[1].split(" ") ?? [];
  return ranges.some((range) => start >= range.slice(0, 3) && start <= range.slice(4));
}
/* The state that a ZIP code belongs to. */
export const stateOfZip = (zip: string) => STATE_CODES.find((code) => zipFits(code, zip));
const STATE_WORDS = new Set([...STATE_CODES.map((code) => code.toLowerCase()), ...CODE_OF.keys()]);
/* Whether a state may start with this word: asked of every word, so it has to be quick. */
const STATE_FIRST = new Set([...STATE_WORDS].map((name) => name.split(" ")[0]));
export const startsState = (word: string) =>
  STATE_FIRST.has(word.toLowerCase().replaceAll(".", ""));
/* "CO", "D.C", "colorado", "New Mexico". */
export const isState = (text: string) => STATE_WORDS.has(text.toLowerCase().replaceAll(".", ""));
export const isProvince = (text: string) =>
  /^(?:AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT)$/.test(text);

/* Every country by its English name: it stays readable, as a state does. */
const regions = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const COUNTRIES = new Set([
  ...LETTERS.flatMap((first) =>
    LETTERS.map((second) => regions.of(first + second)?.toLowerCase() ?? ""),
  ),
  ..."usa|u.s.a|united states of america|uk|u.k|england|scotland|wales|great britain|hong kong|korea|holland|czech republic|turkey|macau".split(
    "|",
  ),
]);
export const isCountry = (text: string) =>
  COUNTRIES.has(text.trim().toLowerCase().replace(/\.$/, ""));

/* State codes that are a word in small letters: "in", "or". */
export const ALSO_WORDS = setOf("AL AS DE HI ID IN LA MA ME OH OK OR PA");
/* What may follow a person's name after a comma: a degree or a first name. "Jane Roe, MD", "WHITFIELD, VIRGINIA". */
export const ALSO_NAMES = setOf("AL MA MD MS PA GA VA MT");

/*
 * What a street ends in, the full word and its short form, so that "Stuart St" and
 * "Stuart Street" are one street. After a number and a capital word one of these
 * is enough to know a street by.
 */
const SHORT: Record<string, string> = {
  street: "st str",
  avenue: "ave av aven",
  boulevard: "blvd boul",
  road: "rd",
  highway: "hwy",
  parkway: "pkwy pky",
  lane: "ln",
  drive: "dr drv",
  court: "ct crt",
  circle: "cir",
  place: "pl",
  way: "wy",
  terrace: "ter terr",
  trail: "trl",
  turnpike: "tpke",
  freeway: "fwy",
  expressway: "expy",
  square: "sq",
  plaza: "plz",
  crescent: "cres",
  alley: "aly",
  broadway: "",
  loop: "",
  esplanade: "",
  causeway: "cswy",
};
const DIRECTIONS: Record<string, string> = {
  north: "n",
  south: "s",
  east: "e",
  west: "w",
  northeast: "ne",
  northwest: "nw",
  southeast: "se",
  southwest: "sw",
};
const UNITS: Record<string, string> = {
  apartment: "apt",
  suite: "ste",
  unit: "units",
  room: "rm",
  floor: "fl flr",
  building: "bldg",
  department: "dept",
  space: "spc",
  bay: "",
  lot: "",
  penthouse: "ph",
  mailbox: "pmb",
  flat: "",
  trailer: "trlr",
};
const spelled = (table: Record<string, string>) =>
  Object.entries(table).flatMap(([word, short]) => [word, ...words(short)].filter(Boolean));
const longest = (list: string[]) => [...list].sort((left, right) => right.length - left.length);
export const SUFFIX = longest(spelled(SHORT)).join("|");
export const DIRECTION = longest(spelled(DIRECTIONS)).join("|");
export const UNIT_WORD = longest(spelled(UNITS)).join("|");
/* Street words that are common ones too: the rules ask more of what stands around them. */
export const ALSO_SUFFIX =
  "bend|bluffs?|close|commons|cove|crest|crossing|gardens|glen|grove|heights|hill|hills|hollow|knoll|landing|mall|meadows?|mews|overlook|pass|path|pike|point|quay|ridge|row|run|summit|trace|view|vista|walk|wharf";
/* In small letters these are a street; "a 4 wheel drive" and "a 2 hour court date" are not. */
export const SURE_SUFFIX = new RegExp(
  `^(?:${["street", "avenue", "boulevard", "road", "highway", "parkway"].flatMap((word) => [word, ...words(SHORT[word])]).join("|")})$`,
  "i",
);
/* A street named in Spanish or French has its kind in front: "Camino del Monte Sol". */
export const STREET_FIRST =
  "calle|camino|caminito|avenida|paseo|via|corte|carretera|carr|rue|rua|cll|avenue of the|avenue of";
/* The end of a street's name in German, Dutch and the Nordic languages: "Havenstraat 18". */
export const STREET_LAST =
  "stra(?:\u00df|ss)e|straat|kade|gasse|platz|weg|allee|gatan|gaten|vej|laan";
/* The first word of a line above a city that may have no number: of a Puerto Rico address, or a ship. */
export const LINE_FIRST =
  "uss|usns|uscgc|urb|urbanizaci[oó]n|cond|condominio|bo|barrio|res|residencial|edif|edificio|sector|parcelas?|parc|reparto|ext|villas?|estancias|jardines";

/* The first word of a city of two words or more, where no comma parts it from the street. */
export const CITY_FIRST = setOf(
  "new san santa los las la el st st. saint ft ft. fort mt mt. mount port palo lake north south east west salt des del de grand green long round cape coral boca baton rancho big little old white",
);

/* Words of a form and of money. A line, a street or a city made of them is a label: "6 City, state, and ZIP code". */
export const FORM_WORDS = setOf(`
  number street address addresses apt suite zip code codes city town state states country province postal
  foreign county name names payer payers recipient recipients employer employers employee employees borrower
  borrowers lender lenders filer filers student students partner partners partnership corporation trust
  beneficiary taxpayer spouse dependent requester issuer telephone phone email date birth ssn ein tin itin id
  wages wage tips salary income tax taxes taxable total amount amounts interest dividends dividend gain loss
  proceeds basis cost balance rent rents royalties deduction deductions credit credits withheld withholding
  refund payment payments benefits fair market value distribution distributions contributions compensation
  federal local form forms schedule part line lines box boxes copy section see instructions if and or for
  the this that with from paid received shares year years month months week weeks day days hour hours minute
  minutes mile miles wheel bedroom percent dollars only other type use principal business place void corrected
  omb rev cat mailing residence purposes description transferred property qualified nonqualified ordinary nondividend capital
  statement account policy plan plans grants hsa msa ira rtaa medicare debtor creditor escrow settlement
  agent closing transaction overpaid firm firms preparer unemployment identification yes`);
export const isFormWord = (word: string) =>
  FORM_WORDS.has(
    word
      .toLowerCase()
      .replace(/['\u2019]s$/, "")
      .replace(/[^\p{L}]/gu, ""),
  );

/* A number before one of these counts something, or numbers a box: "a 4 wheel drive", "2 Principal place". */
const COUNTED = setOf(`
  principal tax number no address name wheel hour hours minute minutes mile miles day days week weeks month months
  year years percent shares sh shs add commercial vacation/short-term bedroom bedrooms dollars sf ft feet acre acres units line lines box part form forms schedule page copy section`);
export const isCounted = (word: string) => COUNTED.has(word.toLowerCase());
/* Of these and a form's words, the ones that streets are named with: "9 Mile Road", "14 Page Street", "County Line Road". */
const IN_STREETS = setOf("mile miles acre acres page day line section box wheel ft");
export const isInStreets = (word: string) => IN_STREETS.has(word.toLowerCase());

const MONTHS = setOf(
  "january february march april may june july august september october november december jan feb mar apr jun jul aug sept oct nov dec",
);
export const isMonth = (word: string) => MONTHS.has(word.toLowerCase());

/* What makes a phrase with a street's name in it a company: "Main Street Capital", "State Street Bank". */
export const COMPANY =
  "capital|corp|corporation|inc|bank|fund|funds|trust|partners|llc|lp|llp|group|holdings|properties|global|advisors|etf|spdr|company|investment|investments|securities|journal|credit|associates|market|financial";

/* What ends a company's name, and no city's or street's: "ACME CORP, CA 94500". */
export const CORPORATE =
  /^(?:inc|llc|lp|llp|lllp|pllc|pc|corp|corporation|co|ltd|plc|holdings|partners)$/i;

/* In running text a city or a street's name does not reach across one of these. */
export const SMALL_WORDS = setOf(
  "a an at in on to is was are were be by of from near and or but the my our his her their its your this that these those with for we i he she they it you as have has had lived live lives living moved move resided resides reside stayed about around then when while until since",
);

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/* Each short form with its full word: "st" is "street". */
const FULL = new Map(
  [SHORT, DIRECTIONS, UNITS].flatMap((table) =>
    Object.entries(table).flatMap(([word, short]) =>
      words(short)
        .filter(Boolean)
        .map((each) => [each, word] as const),
    ),
  ),
);
/* A street in one spelling: "2847 Stuart St." and "2847-stuart-street" are both "2847 stuart street". */
export const streetKey = (text: string): string =>
  (
    plain(text)
      .replace(/['\u2019]/g, "")
      .match(/[\p{L}\d]+/gu) ?? []
  )
    .map((word) => FULL.get(word) ?? word)
    .join(" ");
/* A city the same way: "St. Louis" is "Saint Louis", "Ft Worth" is "Fort Worth". */
export const cityKey = (text: string): string =>
  streetKey(text)
    .replace(/^street /, "saint ")
    .replace(/^ft /, "fort ")
    .replace(/^mt /, "mount ");

/* The ways a first word may be written, in small letters. */
export function spellingsOf(word: string): Set<string> {
  const small = plain(word);
  const full = FULL.get(small) ?? small;
  const all = [word.toLowerCase(), small, small.replace(/['\u2019]/g, ""), full];
  for (const [short, long] of FULL) if (long === full) all.push(short);
  const saint = /^(?:st|street|saint)$/.test(small) ? ["st", "saint"] : [];
  const fort = /^(?:ft|fort)$/.test(small) ? ["ft", "fort"] : [];
  const mount = /^(?:mt|mount)$/.test(small) ? ["mt", "mount"] : [];
  return new Set([...all, ...saint, ...fort, ...mount]);
}

const NUMBERED = /^\d+[a-z]? /;
const ENDS_AS_STREET = new RegExp(
  ` (?:${[...Object.keys(SHORT), ...Object.keys(DIRECTIONS)].join("|")})$`,
);
/* A street's name without its house number, when that still names a street. */
export function streetName(text: string): string | undefined {
  const all = streetKey(text);
  const name = all.replace(NUMBERED, "");
  return name !== all && ENDS_AS_STREET.test(name) ? name : undefined;
}

/* Two words or more, with a number or a street word: enough to be swept through every text. */
export const isStreet = (text: string): boolean => {
  const key = streetKey(text);
  return key.includes(" ") && (/\d/.test(key) || ENDS_AS_STREET.test(key));
};

/*
 * Whether `next` is the street on file. "Stuart Street" is "2847 Stuart Street", so
 * that "the Stuart Street rental" names the property Cade already knows; the
 * other way round it could be any house on the street.
 */
export const sameStreet = (held: string, next: string): boolean =>
  streetKey(held) === streetKey(next) || streetName(held) === streetKey(next);
export const sameCity = (left: string, right: string) => cityKey(left) === cityKey(right);
/* A ZIP code and the same with four digits more are one place. */
export const sameZip = (left: string, right: string) =>
  /^\d{5}/.test(left) ? left.slice(0, 5) === right.slice(0, 5) : plain(left) === plain(right);
