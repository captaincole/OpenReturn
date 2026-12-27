/* Madison: her answers and eight documents, then the deductions conversation to its close. */
import { $, expect } from "@wdio/globals";
import { Intake, modelInUse, openScreen, startReturn } from "./chat.ts";
import { deductionsState } from "./deductionsState.ts";
import {
  amountReply,
  lifeAnswer,
  NAMED_EXPENSE,
  OPENING,
  RETURN_DOCUMENTS,
  returnAnswer,
  returnReply,
  type AmountProgress,
} from "./madisonAnswers.ts";
import {
  closingProblems,
  deductionFactProblems,
  documentProblems,
  namedExpenseProblems,
  type DeductionsState,
} from "./madisonChecks.ts";
import { Summary, type Turn } from "./summary.ts";

const MAX_DEDUCTION_TURNS = 14;
const MAX_RETURN_FOLLOW_UPS = 5;
/* The empty deductions conversation offers this message as a button. */
const START = "Check my deductions and ask the life questions.";

type Progress = AmountProgress & { named: boolean; back: boolean };

/* One message with her answers, then one document in each message. */
async function runReturn(intake: Intake): Promise<void> {
  let cadeSaid = await intake.say("return", "Return 1", OPENING);
  for (const [index, document] of RETURN_DOCUMENTS.entries()) {
    const turn = returnReply(cadeSaid, document);
    cadeSaid = await intake.say("return", `Return ${index + 2}`, turn);
  }
}

/* The comparison waits for the return: she answers its questions until the step moves on. */
async function finishReturn(intake: Intake): Promise<Turn> {
  let text = "I am back from the Deductions screen. What else do you need for our return?";
  for (let followUp = 1; followUp <= MAX_RETURN_FOLLOW_UPS; followUp++) {
    const cadeSaid = await intake.say("return", `Return follow-up ${followUp}`, { text });
    if ((await deductionsState(intake.filing)).next.step !== "wait_for_return") break;
    text = returnAnswer(cadeSaid) ?? "That is everything we have. Please record it.";
  }
  return { text: "I answered the return's questions. Please go on." };
}

/* A tap on Yes or No for each question; one message then carries every answer. */
function pickLifeAnswers(answers: { ask: string; yes?: boolean }[]): Turn {
  const label = answers.length === 1 ? undefined : `Send ${answers.length} answers`;
  return {
    text: answers.map(({ ask, yes }) => `${ask} ${yes ? "Yes" : "No"}.`).join(" "),
    tap: async () => {
      for (const { ask, yes } of answers) {
        /* Cade can write the same question in a list of his own: only the app's row has buttons. */
        const row = $("main").$(`.//li[contains(., "${ask}") and .//button]`);
        await row.$(`button=${yes ? "Yes" : "No"}`).click();
      }
      if (label) await $(`button=${label}`).click();
    },
  };
}

/* Her next message, or the reason that the answer sheet has none. */
async function nextTurn(
  intake: Intake,
  { next }: DeductionsState,
  cadeSaid: string,
  progress: Progress,
): Promise<Turn | string> {
  if (next.step === "wait_for_return") {
    if (progress.back) return `the comparison still waits for the return: ${next.why}`;
    progress.back = true;
    return finishReturn(intake);
  }
  if (next.step === "ask_life_questions") {
    const answers = (next.questions ?? []).map(({ ask }) => ({ ask, yes: lifeAnswer(ask) }));
    const unknown = answers.find(({ yes }) => yes === undefined);
    if (unknown) return `the answer sheet has no rule for "${unknown.ask}"`;
    return pickLifeAnswers(answers);
  }
  if (next.step === "ask_anything_else") {
    const text = progress.named ? next.done! : NAMED_EXPENSE;
    progress.named = true;
    return { text, tap: () => $(`button=${text}`).click() };
  }
  const reply = amountReply(cadeSaid, progress);
  if (reply) return reply;
  if (next.step === "close") return { text: "Please close the deductions." };
  return `the answer sheet has no rule for Cade's message (step ${next.step})`;
}

async function runDeductions(intake: Intake, summary: Summary): Promise<DeductionsState> {
  const progress: Progress = { sent1098: false, answered: new Set(), named: false, back: false };
  let cadeSaid = await intake.say("deductions", "Deductions 1", { text: START });
  let view = await deductionsState(intake.filing);
  for (let turn = 2; view.next.step !== "closed" && turn <= MAX_DEDUCTION_TURNS; turn++) {
    const sent = await nextTurn(intake, view, cadeSaid, progress);
    if (typeof sent === "string") {
      summary.note(`deductions stopped: ${sent}`);
      break;
    }
    cadeSaid = await intake.say("deductions", `Deductions ${turn}`, sent);
    view = await deductionsState(intake.filing);
  }
  return view;
}

describe("Madison", () => {
  const summary = new Summary("Madison");
  let model = "unknown";
  after(() => summary.finish(model));

  it("goes from her documents to closed deductions", async () => {
    const filing = await summary.plumbing("a new return opens", startReturn);
    model = await modelInUse();
    const intake = new Intake(filing, summary);
    await runReturn(intake);
    summary.check("the documents are read as printed", "model", await documentProblems(filing));

    const view = await runDeductions(intake, summary);
    summary.check("the named expense counts elsewhere", "model", namedExpenseProblems(view));
    summary.check("each deduction amount is right", "model", await deductionFactProblems(filing));
    summary.check("the deductions close as itemized", "model", closingProblems(view));
    if (view.next.step === "closed")
      await summary.plumbing("the window shows the deductions as decided", async () => {
        await openScreen("Deductions");
        await $("span=Decided").waitForDisplayed();
      });
    await intake.screenshot("deductions");
    await intake.waitForReviews();
    summary.reachedTheEnd();
    expect(summary.failed()).toEqual([]);
  });
});
