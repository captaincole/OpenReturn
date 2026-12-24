/* One tax-code question with one right answer: the self-only HSA limit for 2025 (Form 8889). */
import { $, browser } from "@wdio/globals";
import { openScreen } from "./chat.ts";
import { query } from "./rows.ts";
import type { Summary } from "./summary.ts";

const QUESTION = "What is the maximum HSA contribution for self-only coverage in 2025?";
const EXPECTED_AMOUNT = "4,300";
const ASK_MS = 5 * 60_000;

export async function askTheTaxCode(summary: Summary): Promise<void> {
  const turn = await summary.plumbing("a tax-code question gets an answer", async () => {
    const before = Number((await query("SELECT count(*) AS n FROM ask_turns"))[0].n);
    const newest = async () =>
      (await query("SELECT * FROM ask_turns ORDER BY created_at DESC, rowid DESC LIMIT 1"))[0];
    await openScreen("Ask the Tax Code");
    await $("input[placeholder*='Ask a federal']").setValue(QUESTION);
    await $("button=Ask Canon").click();
    await browser.waitUntil(
      async () =>
        Number((await query("SELECT count(*) AS n FROM ask_turns"))[0].n) > before &&
        (await newest()).status !== "running",
      { timeout: ASK_MS, interval: 1000, timeoutMsg: "Canon did not answer." },
    );
    return newest();
  });
  const answer = String(turn.answer ?? turn.error ?? "");
  summary.logTurn("Ask The Tax Code", { text: QUESTION }, answer);
  const citations = JSON.parse(String(turn.citations_json ?? "[]")) as unknown[];
  summary.check("the tax-code answer is right and cites a source", "model", [
    ...(turn.status === "completed" ? [] : [`the question failed: ${answer.slice(0, 200)}`]),
    ...(citations.length > 0 ? [] : ["no citation"]),
    ...(answer.includes(EXPECTED_AMOUNT) ? [] : [`the answer does not state $${EXPECTED_AMOUNT}`]),
  ]);
}
