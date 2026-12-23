import { findIds, type IdMatch } from "../../../../src/mastra/redact/find";

const PLACES = ["ADDR", "CITY", "ZIP"];

/*
 * The numbers, contacts and birth dates in a text, for the tests of the rules that find
 * them. The parts of an address in their texts are found as well and have tests of
 * their own (places.test.ts).
 */
export const numbersIn = (text: string, context = ""): IdMatch[] =>
  findIds(text, context).filter(({ kind }) => !PLACES.includes(kind));
