/* What a person does in the window during an intake: open a return, talk to Cade, attach a file. */
import { $, browser } from "@wdio/globals";
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { invoke, openApp, withoutTransitions } from "../support/app.ts";
import {
  documentsOf,
  query,
  rejectedDecisions,
  unreviewedDecisions,
  verdictCounts,
} from "./rows.ts";
import type { Summary, Turn } from "./summary.ts";

export type Conversation = "return" | "deductions";

const SCREENS: Record<Conversation, string> = {
  return: "Talk to Cade",
  deductions: "Deductions",
};
const TURN_MS = 15 * 60_000; // one turn on a local model, tool calls included
const REVIEW_MS = 20 * 60_000;

/* The words of an error that the page makes, not the model: a missing global, a broken call. */
const PAGE_ERROR =
  /Can't find variable|is not a function|undefined is not|null is not|not available in/;

export const openScreen = (name: string) => $("nav").$(`button*=${name}`).click();
const working = () => $("button=Working…").isExisting();

export async function modelInUse(): Promise<string> {
  const rows = await query(
    `SELECT key, value FROM desktop_settings WHERE key IN ('provider', 'model')`,
  );
  const setting = new Map(rows.map((row) => [String(row.key), String(row.value)]));
  return `${setting.get("provider")}/${setting.get("model")}`;
}

async function requireModel(): Promise<void> {
  const provider = (await modelInUse()).split("/")[0];
  if (provider === "ollama" || provider === "custom") return;
  if ((await invoke<string>("keychain_key_source", { provider })) === "none")
    throw new Error(
      `No model key for "${provider}". Start \`npm run sandbox\` with its API key set (e.g. GOOGLE_GENERATIVE_AI_API_KEY).`,
    );
}

/** Opens a new return and gives its id. */
export async function startReturn(): Promise<string> {
  await openApp();
  await requireModel();
  const before = (await query("SELECT id FROM filings")).length;
  await $("button*=New 2025 return").click();
  await browser.waitUntil(async () => (await query("SELECT id FROM filings")).length > before);
  const [newest] = await query(
    "SELECT id FROM filings ORDER BY created_at DESC, rowid DESC LIMIT 1",
  );
  return String(newest.id);
}

/* Gives the composer's file input a file, as a choice in the dialog does. */
async function attach(path: string): Promise<void> {
  const problem = await browser.execute(
    (name: string, base64: string) => {
      const input = document.querySelector<HTMLInputElement>("form label input[type=file]");
      if (!input) return "The composer has no file input.";
      const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
      const files = new DataTransfer();
      files.items.add(new File([bytes], name, { type: "application/pdf" }));
      input.files = files.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      return null;
    },
    basename(path),
    readFileSync(path).toString("base64"),
  );
  if (problem) throw new Error(problem);
  await $("span*=Attached:").waitForDisplayed();
}

export class Intake {
  constructor(
    readonly filing: string,
    private readonly summary: Summary,
  ) {}

  private threadId = (conversation: Conversation) => `${this.filing}::${conversation}`;

  /** Sends one message and waits for Cade's whole turn. Gives his last words. */
  async say(conversation: Conversation, heading: string, turn: Turn): Promise<string> {
    const thread = this.threadId(conversation);
    const messages = () =>
      query(
        "SELECT role, content FROM desktop_messages WHERE thread_id = ? ORDER BY created_at, rowid",
        [thread],
      );
    const before = (await messages()).length;
    await openScreen(SCREENS[conversation]);
    if (turn.file) await attach(turn.file);
    if (turn.tap) await turn.tap();
    else {
      await $("form input:not([type=file])").setValue(turn.text);
      await $("button=Send").click();
    }
    await browser.waitUntil(working, { timeout: 30_000, timeoutMsg: "The turn did not start." });
    await browser.waitUntil(async () => !(await working()), { timeout: TURN_MS, interval: 1000 });

    const added = (await messages()).slice(before);
    const said = added.filter((row) => row.role === "assistant" && String(row.content).trim());
    const reply = String(said.at(-1)?.content ?? "");
    this.summary.logTurn(heading, turn, reply);
    this.noteToolErrors(heading, added);
    /* The chat shows a failed model call as "Error: …" and stores no answer for it. */
    if (added.at(-1)?.role !== "assistant") {
      const screen = (await $("main").getText()).split("Error: ")[1]?.slice(0, 300);
      const kind = screen ? "plumbing" : "model";
      const why = `${heading}: ${screen ?? "no answer after the last tool call"}`;
      this.summary.check("each turn ends with an answer", kind, [why]);
      if (screen) throw new Error(why);
    } else this.summary.check("each turn ends with an answer", "plumbing", []);
    if (turn.file) await this.expectStored(turn.file);
    return reply;
  }

  /* A tool that refuses the model's input is the model's mistake; a page error is ours. */
  private noteToolErrors(heading: string, added: Record<string, unknown>[]): void {
    const errors = added
      .filter((row) => row.role === "tool" && String(row.content).startsWith('{"error"'))
      .map((row) => `${heading}: ${String(row.content).slice(0, 200)}`);
    for (const error of errors) this.summary.note(`tool error in ${error}`);
    const ours = errors.filter((error) => PAGE_ERROR.test(error));
    this.summary.check("no tool breaks in the page", "plumbing", ours);
    if (ours.length > 0) throw new Error(ours[0]);
  }

  private async expectStored(file: string): Promise<void> {
    const uploads = await documentsOf(this.filing, "uploads");
    const stored = uploads.some((document) => document.filename === basename(file));
    this.summary.check("each upload is stored", "plumbing", stored ? [] : [basename(file)]);
  }

  /**
   * Waits for Canon's reviews. One that never ran, or broke, is a broken app. Both people have
   * plain cases with a known answer, so a verdict of "inaccurate" is a mistake of Cade or of
   * Canon. "needs_more_facts" is only noted: Canon asks for more on right decisions too.
   */
  async waitForReviews(): Promise<void> {
    const pending = async () => (await verdictCounts(this.filing)).pending ?? 0;
    await browser
      .waitUntil(async () => (await pending()) === 0, { timeout: REVIEW_MS, interval: 3000 })
      .catch(() => undefined);
    const counts = await verdictCounts(this.filing);
    this.summary.note(`reviews: ${JSON.stringify(counts)}`);
    const broken = ["pending", "review_unreached", "review_failed"].filter((name) => counts[name]);
    const missed = await unreviewedDecisions(this.filing);
    this.summary.check("every review ends", "plumbing", [
      ...broken.map((name) => `${counts[name]} ${name}`),
      ...missed.map((key) => `no review of ${key}`),
    ]);
    const rejected = await rejectedDecisions(this.filing);
    this.summary.check("Canon calls no decision wrong", "model", rejected);
  }

  async screenshot(name: string): Promise<void> {
    await withoutTransitions();
    await browser.saveScreenshot(join(this.summary.dir, `${name}.png`));
  }
}
