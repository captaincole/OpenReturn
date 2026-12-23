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

/*
 * The kind and token for a value that `held` does not have yet. It joins the
 * value it is another spelling of. When it could be a spelling of two different
 * values (a masked SSN, and two people whose numbers end in the same four
 * digits), it gets a number of its own.
 */
export function nextToken(
  kind: Kind,
  value: string,
  held: ReadonlyArray<Held>,
): { kind: Kind; token: string } {
  const same = held.filter((each) => alike(each.kind, kind) && KINDS[kind].same(each.value, value));
  const names = new Set(same.map((each) => `${each.kind}-${partsOf(each.token).number}`));
  if (names.size === 1) {
    /* The letters of all its spellings: one may be the same as the first and not as this one. */
    const [name] = names;
    const letters = held
      .filter((each) => `${each.kind}-${partsOf(each.token).number}` === name)
      .map((each) => indexOf(partsOf(each.token).letters));
    const [{ kind: first, token }] = same;
    const { number } = partsOf(token);
    return {
      kind: first,
      token: nameOf(first, value, number, lettersOf(Math.max(...letters) + 1)),
    };
  }
  const numbers = held
    .filter((each) => each.kind === kind)
    .map((each) => partsOf(each.token).number);
  return { kind, token: nameOf(kind, value, Math.max(0, ...numbers) + 1) };
}
