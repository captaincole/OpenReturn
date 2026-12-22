/*
 * With REDACT_IDS on, Cade reads and writes a token ([SSN-1]) where a document
 * or a message has a number, a name or an address, and so does the saved
 * conversation. The person reads the values: the page puts each one where its
 * token stands, at the moment it draws the text. The messages in memory keep
 * their tokens.
 *
 * A value came from a document, so it is data. In plain text React shows it as
 * it is. In Markdown it goes in after the Markdown was read (putValues), so a
 * payer named "**[Free](http://...)**" shows those characters and no link.
 */

/* Token to what the page shows for it. Null: this filing has no tokens, and text stays as it is. */
export type TokenValues = Readonly<Record<string, string>>;

interface KindRow {
  /* What the person reads when there is no value to show. */
  name: string;
  /* An ID number shows its last characters behind this. Without it, the whole value shows. */
  mask?: string;
}

/*
 * The kinds of token, by the word in it. Keep in sync by hand with
 * PLACEHOLDER_KINDS in engine/src/placeholders.ts; a test compares the two.
 */
const KINDS: Record<string, KindRow> = {
  SSN: { name: "SSN", mask: "•••-••-" },
  ITIN: { name: "ITIN", mask: "•••-••-" },
  ATIN: { name: "ATIN", mask: "•••-••-" },
  EIN: { name: "EIN", mask: "••-•••" },
  TIN: { name: "tax ID", mask: "••••" },
  RTN: { name: "routing number", mask: "••••" },
  ACCT: { name: "account number", mask: "••••" },
  ID: { name: "ID number", mask: "••••" },
  PHONE: { name: "phone number" },
  EMAIL: { name: "email address" },
  DOB: { name: "date of birth" },
  NAME: { name: "name" },
  ORG: { name: "company name" },
  ADDR: { name: "street address" },
  CITY: { name: "city" },
  ZIP: { name: "ZIP code" },
};

export const isTokenKind = (kind: string): boolean => Object.hasOwn(KINDS, kind);

/* `[KIND-n]`, a year before the number for a date of birth, a letter after it for another spelling. */
const NAME = String.raw`([A-Z]+)-(?:\d{4}-)?\d+[a-z]{0,2}`;
const TOKEN = new RegExp(String.raw`\[${NAME}\]`, "g");

/*
 * What the page shows for a value: of an ID number the last four characters, of
 * a short one half. The server does this, so the browser never gets the rest. A
 * kind this file does not know counts as a number. Characters that show as
 * nothing or turn the text around are left out.
 */
export function shownValue(kind: string, value: string): string {
  const row: KindRow = isTokenKind(kind) ? KINDS[kind] : { name: "", mask: "••••" };
  if (row.mask === undefined) return value.replace(/\s+/g, " ").replace(/\p{C}/gu, "").trim();
  const written = value.replace(/[^\p{L}\p{N}]/gu, "");
  const last = Math.min(4, Math.floor(written.length / 2));
  return row.mask + written.slice(written.length - last);
}

const hasValue = (token: string, values: TokenValues) => Object.hasOwn(values, token);

/*
 * A token with no value (Cade made it up, or the values did not load) says what
 * it stands for: "[SSN not shown]". Text that only looks like one, such as
 * "[W-2]", stays.
 */
function valueOf(token: string, kind: string, values: TokenValues): string {
  if (hasValue(token, values)) return values[token];
  return isTokenKind(kind) ? `[${KINDS[kind].name} not shown]` : token;
}

/* Plain text with its values. */
export const withValues = (text: string, values: TokenValues | null): string =>
  values ? text.replace(TOKEN, (token, kind: string) => valueOf(token, kind, values)) : text;

/* The tokens in a text that have no value yet, each once. */
export function unknownTokens(text: string, values: TokenValues): string[] {
  const unknown = [...text.matchAll(TOKEN)]
    .filter(([token, kind]) => isTokenKind(kind) && !hasValue(token, values))
    .map(([token]) => token);
  return [...new Set(unknown)];
}

/* A reply arrives in pieces: "[NAM" at the end of one waits for the rest. */
const CUT = /\\?\[(?:[A-Z]*|[A-Z]+-(?:\d{4}-)?\d*[a-z]{0,2}\\?)$/;
export const withoutCutToken = (text: string): string => text.replace(CUT, "");

/*
 * Markdown gives brackets a meaning: "[ORG-1]: 52,000" on a line of its own
 * defines a link and vanishes. So two private characters stand in for a token's
 * brackets while the Markdown is read. Models also write \[SSN-1\].
 */
const [OPEN, CLOSE] = ["\uE000", "\uE001"];
const IN_MARKDOWN = new RegExp(String.raw`\\?\[(${NAME})\\?\]`, "g");
const HELD = new RegExp(`${OPEN}(${NAME})${CLOSE}`, "g");
/* In an address the two are percent-encoded. */
const HELD_IN_URL = new RegExp(
  `(?:${OPEN}|${encodeURIComponent(OPEN)})(${NAME})(?:${CLOSE}|${encodeURIComponent(CLOSE)})`,
  "gi",
);

export const markdownWithTokens = (text: string, values: TokenValues): string =>
  text.replace(IN_MARKDOWN, (written, name: string, kind: string) =>
    isTokenKind(kind) || hasValue(`[${name}]`, values) ? OPEN + name + CLOSE : written,
  );

/* As much of a parsed page (hast) as the walk below needs. */
interface PageNode {
  type: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: PageNode[];
}

/*
 * The rehype plugin that puts the values in, into text alone. An attribute gets
 * its token back: a link or an image whose address held a value would send it
 * to another site.
 */
export const putValues = (values: TokenValues) => (page: PageNode) => {
  const visit = (node: PageNode) => {
    if (typeof node.value === "string") {
      const text = node.value.replace(HELD, (_, name: string, kind: string) =>
        valueOf(`[${name}]`, kind, values),
      );
      /* HTML that Cade wrote shows as text; with a value in it, it must stay text. */
      if (text !== node.value) Object.assign(node, { type: "text", value: text });
    }
    for (const [name, value] of Object.entries(node.properties ?? {})) {
      if (typeof value === "string") node.properties![name] = value.replace(HELD_IN_URL, "[$1]");
    }
    node.children?.forEach(visit);
  };
  visit(page);
};

export async function fetchTokenValues(): Promise<TokenValues> {
  const res = await fetch("/api/tokens", { cache: "no-store" });
  if (!res.ok) throw new Error(`tokens fetch failed: ${res.status}`);
  return ((await res.json()) as { tokens: TokenValues }).tokens;
}
