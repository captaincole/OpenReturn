/*
 * What a run found, in two kinds. plumbing: the app broke, and the run stops at the first
 * one. model: it can be a mistake of the model, so every model check runs before the run
 * fails. Run a model failure again before you debug it.
 */
import { appendFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { desktopDir } from "../support/paths.ts";

type Kind = "plumbing" | "model";

export interface Turn {
  text: string;
  /** A document of the scenario, by its path. */
  file?: string;
  /** Sends this turn with the window's own buttons, in place of typing the text. */
  tap?: () => Promise<void>;
}

const firstLine = (err: unknown) =>
  (err instanceof Error ? err.message : String(err)).split("\n")[0].slice(0, 300);

export class Summary {
  readonly dir: string;
  private readonly started = Date.now();
  private readonly results: { name: string; kind: Kind; problems: string[] }[] = [];
  private readonly notes: string[] = [];
  private ended = false;

  constructor(private readonly who: string) {
    this.dir = join(desktopDir, ".scratch/intake", who.toLowerCase());
    rmSync(this.dir, { recursive: true, force: true });
    mkdirSync(this.dir, { recursive: true });
  }

  async plumbing<T>(name: string, run: () => Promise<T>): Promise<T> {
    try {
      const value = await run();
      this.check(name, "plumbing", []);
      return value;
    } catch (err) {
      this.check(name, "plumbing", [firstLine(err)]);
      throw err;
    }
  }

  /* A check that runs each turn has one row: its first failure, or a pass. */
  check(name: string, kind: Kind, problems: string[]): void {
    const known = this.results.find((result) => result.name === name);
    if (!known) this.results.push({ name, kind, problems });
    else if (known.problems.length === 0) known.problems = problems;
  }

  note(text: string): void {
    this.notes.push(text);
  }

  logTurn(heading: string, sent: Turn, reply: string): void {
    const file = sent.file
      ? ` [attached ${sent.file.split("/").pop()}]`
      : sent.tap
        ? " [tapped]"
        : "";
    appendFileSync(
      join(this.dir, "transcript.md"),
      `## ${heading}\n\n**${this.who}:** ${sent.text}${file}\n\n**Cade:** ${reply}\n\n`,
    );
  }

  private failures = () => this.results.filter((result) => result.problems.length > 0);

  /** The checks that failed, by name. */
  failed = (): string[] => this.failures().map(({ kind, name }) => `${kind}: ${name}`);

  /** Writes summary.md, and prints it. */
  /** The last line of a run. Without it a run that broke in the middle would look like a pass. */
  reachedTheEnd(): void {
    this.ended = true;
  }

  finish(model: string): void {
    if (!this.ended)
      this.check("the run reaches its end", "plumbing", ["it stopped: see the test's error"]);
    const failed = this.failures();
    const broken = failed.some((result) => result.kind === "plumbing");
    const outcome = failed.length > 0 ? "FAIL (model: run again before you debug)" : "PASS";
    const rows = this.results.map(({ name, kind, problems }) => {
      const more = problems.length > 6 ? ` (+${problems.length - 6} more)` : "";
      const detail = problems.slice(0, 6).join("; ") + more;
      return `| ${problems.length > 0 ? "**FAIL**" : "pass"} | ${kind} | ${name} | ${detail} |`;
    });
    const lines = [
      `# ${this.who}: ${broken ? "FAIL (plumbing)" : outcome}`,
      "",
      `${Math.round((Date.now() - this.started) / 1000)} s, model ${model}`,
      "",
      "| result | kind | check | detail |",
      "| --- | --- | --- | --- |",
      ...rows,
      "",
      ...this.notes.map((line) => `- ${line}`),
      "",
    ];
    writeFileSync(join(this.dir, "summary.md"), lines.join("\n"));
    console.log(lines.join("\n"));
  }
}
