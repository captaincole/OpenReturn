import { isReadHere } from "../redact/setting";
import type { Conversation } from "../threads";

/*
 * What Cade is told only while local reading is on: what a token is, that the page
 * shows the person the value where he writes one (the page has to do that), and that a
 * document reaches him as text read on the taxpayer's computer, so what is only
 * drawn on it, and what could not be read, does not. With the flag off the prompt
 * is the conversation's own text and nothing here is sent.
 *
 * The return conversation calls the person "the user"; the deductions
 * conversation says "the taxpayer".
 */
export function redactionRules(conversation: Conversation): string {
  const person = conversation === "return" ? "user" : "taxpayer";
  const sentences = [
    `A token like \`[SSN-1]\` or \`[ACCT-1]\` stands for a real value on file: pass it to tools exactly as written.`,
    `Write it the same way to the ${person}, brackets included and never inside a link: the page shows them the value in its place, and for an ID number only its last four digits. They don't see the token, so never explain it.`,
    `\`[NAME-1]\` is one word of a person's name, \`[ORG-1]\` a company, a school or another organization, \`[ADDR-1]\`, \`[CITY-1]\` and \`[ZIP-1]\` the parts of an address, and \`[DOB-1982-1]\` a date of birth in the year it shows. An age can turn on the day, so never work one out from the year: the tools count it from the full date. Where a fact itself wants an age, ask for it.`,
    `A letter means the same value written another way: \`[SSN-1b]\` is \`[SSN-1]\`.`,
    `You never see an uploaded file itself. It is read on the ${person}'s own computer, and you get its text, between a line that starts \`[Document\` and one that starts \`[End of document\`, with the columns kept: a value stands under its box label or to its right.`,
    `What is only drawn on the page, such as a check mark in a box, may be missing: ask about it when the return depends on it.`,
    `A value followed by \`(?)\` was hard to read: before you record it, ask the ${person} to confirm it, or to type it when it is a token, and then pass it without the mark.`,
    `Of an address you see only the state: ask for the county, and whether the ${person} lives at the mailing address, which may be a P.O. box.`,
    `A document or page that says \`not read\` did not reach you: tell the ${person} the reason it gives, and ask for a copy that can be read or for the values you need from it. If an upload card is open for it, close it with \`dismiss-requested-action\` and make a new one for the better copy.`,
  ];
  /* One paragraph under its own heading, like every other section of the prompt. */
  return `## ID redaction is on\n\n${sentences.join(" ")}`;
}

/* The instructions this file gave out, whole. */
const OWN = new Set<string>();
/*
 * Whether a system message is an agent's own instructions. They hold nothing of
 * anyone's, so the app leaves them as written: a value on file that is also an
 * example in them ("Oakland, CA") would otherwise turn into a token there, and the
 * words around it would say what the token stands for.
 */
export const isOwnInstructions = (text: string) => OWN.has(text);

/*
 * An agent's instructions as a function: the app calls it on each turn, so the
 * flag is read then, not when the module loads.
 *
 * Call it as the module loads, with text written in this repo. the app sends on
 * what it is given as it stands, so nothing of a filing may ever be in it.
 */
export function withRedactionRules(instructions: string, conversation: Conversation) {
  const all = `${instructions}\n\n${redactionRules(conversation)}`;
  OWN.add(all);
  return () => (isReadHere() ? all : instructions);
}
