import { redactIds } from "../models";
import type { Conversation } from "../threads";

/*
 * What Cade is told only while REDACT_IDS is on: what a token is, and that a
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
    `A token like \`[SSN-1]\` or \`[ACCT-1]\` stands for a real number on file: pass it to tools exactly as written, and never show a token to the ${person} (say "your SSN on file" instead).`,
    `A letter means the same number written another way: \`[SSN-1b]\` is \`[SSN-1]\`.`,
    `You never see an uploaded file itself. It is read on the ${person}'s own computer, and you get its text, between a line that starts \`[Document\` and one that starts \`[End of document\`, with the columns kept: a value stands under its box label or to its right.`,
    `What is only drawn on the page, such as a check mark in a box, may be missing: ask about it when the return depends on it.`,
    `A value followed by \`(?)\` was hard to read: before you record it, ask the ${person} to confirm it, or to type it when it is a token.`,
    `A document or page that says \`not read\` did not reach you: tell the ${person} the reason it gives, and ask for a copy that can be read or for the values you need from it. If an upload card is open for it, close it with \`dismiss-requested-action\` and make a new one for the better copy.`,
  ];
  /* One paragraph under its own heading, like every other section of the prompt. */
  return `## ID redaction is on\n\n${sentences.join(" ")}`;
}

/*
 * An agent's instructions as a function: Mastra calls it on every request, so the
 * flag is read then, not when the module loads.
 */
export const withRedactionRules = (instructions: string, conversation: Conversation) => () =>
  redactIds() ? `${instructions}\n\n${redactionRules(conversation)}` : instructions;
