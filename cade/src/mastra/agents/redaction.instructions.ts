import { redactIds } from "../models";
import { ATTACHMENT_WITHHELD } from "../redact/attachments";
import type { Conversation } from "../threads";

/*
 * What Cade is told only while REDACT_IDS is on: what a token is, that a file
 * never reaches him, and what to do in place of an upload. With the flag off the
 * prompt is the conversation's own text and nothing here is sent.
 *
 * The return conversation calls the person "the user" and can attach a document
 * the return must include; the deductions conversation says "the taxpayer" and
 * has no such tool.
 */
export function redactionRules(conversation: Conversation): string {
  const person = conversation === "return" ? "user" : "taxpayer";
  const sentences = [
    `A token like \`[SSN-1]\` or \`[ACCT-1]\` stands for a real number on file: pass it to tools exactly as written, and never show a token to the ${person} (say "your SSN on file" instead).`,
    `You cannot read attachments while ID redaction is on: \`${ATTACHMENT_WITHHELD}\` in a message means the ${person} tried to send a file and you did not get it. Say so in one sentence and ask them to type the values you need from that document.`,
    `This replaces what the sections above say about uploads: never ask for an upload of a document you would read, and never call \`request-document-upload\` for one. If an upload card is open for that document, close it with \`dismiss-requested-action\` and ask for the typed values.`,
  ];
  if (conversation === "return") {
    sentences.push(
      `The one exception is a document the return must include (an \`attachment.\` key in \`attachments\` of \`get-case-state\`): it is stored and attached, never read, so request it and call \`attach-document\` after its upload as usual.`,
    );
  }
  /* One paragraph under its own heading, like every other section of the prompt. */
  return `## ID redaction is on\n\n${sentences.join(" ")}`;
}

/*
 * An agent's instructions as a function: Mastra calls it on every request, so the
 * flag is read then, not when the module loads.
 */
export const withRedactionRules = (instructions: string, conversation: Conversation) => () =>
  redactIds() ? `${instructions}\n\n${redactionRules(conversation)}` : instructions;
