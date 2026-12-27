import { alike, type Kind, KINDS } from "./kinds";

/*
 * How a token is named: [SSN-1], the kind and the value's number in this filing,
 * and a letter for each further way the same value is written, [SSN-1b]. A form
 * prints "666 47 3826" where the next one prints "666-47-3826": two tokens with
 * one number tell the model that both are the same person's, and each still
 * restores to the text it replaced. A birth date shows its year: [DOB-1982-1].
 */

export interface Held {
  kind: Kind;
  token: string;
  value: string;
}

/* The kind that a token's name begins with. */
export const kindOf = (token: string) => token.slice(1, token.indexOf("-")) as Kind;

const PARTS = /-(\d+)([a-z]*)\]$/;
/* [DOB-1982-1]: what the kind shows of its value stands before the number. */
const nameOf = (kind: Kind, value: string, number: number, letters = "") => {
  const shown = KINDS[kind].shown?.(value);
  return `[${kind}-${shown ? `${shown}-` : ""}${number}${letters}]`;
};
const partsOf = (token: string) => {
  const [, number, letters] = PARTS.exec(token) ?? [];
  return { number: Number(number), letters };
};

/* 0 is the value's first spelling and has no letter, then b to z, ba, bb, … */
const lettersOf = (index: number): string =>
  index === 0
    ? ""
    : (index < 26 ? "" : lettersOf(Math.floor(index / 26))) +
      String.fromCharCode(97 + (index % 26));
const indexOf = (letters: string) =>
  [...letters].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 97, 0);

const KIND_LIST = Object.keys(KINDS) as Kind[];

/*
 * The names a filing's values have, for naming one more. They are kept by what tells a
 * value again (kinds.ts, keys), so a new one costs the same however many are held.
 */
export class Names {
  /* "SSN 666123456" → "SSN-1" */
  private readonly byKey = new Map<string, Set<string>>();
  /* The highest number of a kind ("SSN"), and the last letter of a name ("SSN-1"). */
  private readonly last = new Map<string, number>();

  constructor(held: Iterable<Held> = []) {
    for (const each of held) this.add(each);
  }

  private raise(name: string, count: number) {
    this.last.set(name, Math.max(count, this.last.get(name) ?? 0));
  }

  private add({ kind, token, value }: Held): void {
    const { number, letters } = partsOf(token);
    const name = `${kind}-${number}`;
    this.raise(kind, number);
    this.raise(name, indexOf(letters));
    for (const each of KIND_LIST.filter((other) => alike(kind, other))) {
      for (const key of KINDS[each].keys(value, true).filter(Boolean)) {
        const names = this.byKey.get(`${each} ${key}`) ?? new Set();
        this.byKey.set(`${each} ${key}`, names.add(name));
      }
    }
  }

  /*
   * The kind and token for a value that none has yet. It joins the value it is
   * another spelling of. When it could be a spelling of two different values (a
   * masked SSN, and two people whose numbers end in the same four digits), it gets
   * a number of its own.
   */
  give(kind: Kind, value: string): { kind: Kind; token: string } {
    const keys = KINDS[kind].keys(value, false);
    const names = new Set(keys.flatMap((key) => [...(this.byKey.get(`${kind} ${key}`) ?? [])]));
    const next = { kind, token: nameOf(kind, value, (this.last.get(kind) ?? 0) + 1) };
    if (names.size === 1) {
      const [name] = names;
      const [first, number] = name.split("-") as [Kind, string];
      /* A letter after all its spellings: one may be the same as the first and not as this one. */
      const letters = lettersOf((this.last.get(name) ?? 0) + 1);
      next.kind = first;
      next.token = nameOf(first, value, Number(number), letters);
    }
    this.add({ ...next, value });
    return next;
  }
}
