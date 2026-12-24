import { findIds, type IdMatch } from "../../../../src/mastra/redact/find";

const WORDS = ["ADDR", "CITY", "ZIP", "NAME", "ORG"];

/*
 * The numbers, contacts and birth dates in a text, for the tests of the rules that find
 * them. The names and the parts of an address in their texts are found as well and have
 * tests of their own (names.test.ts, orgs.test.ts, places.test.ts).
 */
export const numbersIn = (text: string, context = ""): IdMatch[] =>
  findIds(text, context).filter(({ kind }) => !WORDS.includes(kind));
