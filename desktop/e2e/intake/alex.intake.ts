/* Alex: one tax question, then his intake to the filled Form 1040 and Form 540. */
import { expect } from "@wdio/globals";
import { OPENING_TURNS, replyTo } from "./alexAnswers.ts";
import {
  decisionProblems,
  fieldProblems,
  latestFormsData,
  pdfProblems,
  w2Problems,
} from "./alexChecks.ts";
import { askTheTaxCode } from "./ask.ts";
import { Intake, modelInUse, startReturn } from "./chat.ts";
import { Summary, type Turn } from "./summary.ts";

const MAX_TURNS = 10;
const EXPECTED_FORMS = ["form-1040", "form-540"];

/* His opening messages, then the answer sheet for each question, until both forms are made. */
async function runIntake(intake: Intake, summary: Summary): Promise<string[]> {
  const script: Turn[] = [...OPENING_TURNS];
  let cadeSaid = "";
  for (let turn = 1; turn <= MAX_TURNS; turn++) {
    const answer = replyTo(cadeSaid);
    const next = script.shift() ?? (answer ? { text: answer } : undefined);
    if (!next) return [`turn ${turn}: the answer sheet has no rule for Cade's question`];
    cadeSaid = await intake.say("return", `Turn ${turn}`, next);
    if (!cadeSaid.trim()) summary.note(`turn ${turn}: Cade said nothing`);
    const made = await latestFormsData(intake.filing);
    if (EXPECTED_FORMS.every((form) => made?.forms[form])) return [];
  }
  return [`no Form 1040 and Form 540 after ${MAX_TURNS} turns`];
}

describe("Alex", () => {
  const summary = new Summary("Alex");
  let model = "unknown";
  after(() => summary.finish(model));

  it("goes from his first message to his filled forms", async () => {
    const filing = await summary.plumbing("a new return opens", startReturn);
    model = await modelInUse();
    await askTheTaxCode(summary);
    const intake = new Intake(filing, summary);
    const stopped = await runIntake(intake, summary);
    summary.check("the intake reaches the filled forms", "model", stopped);
    if (stopped.length === 0)
      summary.check("each form is a PDF", "plumbing", await pdfProblems(filing, ["1040", "540"]));
    await intake.screenshot("return");
    summary.check("the W-2 is read as printed", "model", await w2Problems(filing));
    summary.check("the required decisions are recorded", "model", await decisionProblems(filing));
    summary.check("each line has its expected value", "model", await fieldProblems(filing));
    await intake.waitForReviews();
    summary.reachedTheEnd();
    expect(summary.failed()).toEqual([]);
  });
});
