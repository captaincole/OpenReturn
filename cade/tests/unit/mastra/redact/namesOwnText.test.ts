import { RequestContext } from "@mastra/core/request-context";
import { evaluateScenario } from "@openreturn/engine";
import { loadScenario } from "@openreturn/engine/scenarios";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { findIds } from "../../../../src/mastra/redact/find";
import { read } from "../../../../src/mastra/redact/idText";
import { knownNames } from "../../../../src/mastra/redact/knownNames";
import { isGiven } from "../../../../src/mastra/redact/words";

/*
 * A name can be an ordinary word, and the sweep for known names runs over everything
 * a model is sent. This is what must not change under it: our own text. Every word of
 * the instructions, the skills, the tools and the case state's keys is somebody's name
 * once here, and none may be taken out of the text.
 *
 * A failure after a change to that text: add the new word to OWN_WORDS
 * (redact/ownWords.ts), or to the list below when it is a proper name in an example.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-own-text-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
/* A hosted model name: no model is called. */
process.env.CADE_MODEL = "anthropic/claude-sonnet-4-6";
delete process.env.CADE_MODEL_URL;

const { cade } = await import("../../../../src/mastra/agents/cade");
const { cadeDeductions } = await import("../../../../src/mastra/agents/cadeDeductions");
const { redactionRules } = await import("../../../../src/mastra/agents/redaction.instructions");
const { topicSkills } = await import("../../../../src/mastra/skills");
const { ingestTools } = await import("../../../../src/mastra/tools/ingest/ingestTools");
const { buildCaseStateForScenario } = await import("../../../../src/mastra/tools/core/caseState");

/* Names in our examples, and words that no name would be written like. */
const EXAMPLES = new Set(
  `Acme Alameda Andrew APPLE Ana Burlington Electrician Fish Gleeman Lakeshore Nice Oakland
  Perrin RAV Schwab Stripe Stuck Toyota XXX Yeah ana andrew gleeman perrin wizard snake Claude`.split(
    /\s+/,
  ),
);

/* Every string and property name under a value. */
const stringsIn = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(stringsIn);
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, item]) => [key, ...stringsIn(item)]);
};
const keysIn = (value: unknown): string[] => {
  if (value === null || typeof value !== "object") return [];
  if (Array.isArray(value)) return value.flatMap(keysIn);
  return Object.entries(value).flatMap(([key, item]) => [key, ...keysIn(item)]);
};

type Tool = { description?: string; inputSchema?: unknown };
const textOf = ({ description = "", inputSchema }: Tool) => {
  if (!(inputSchema instanceof z.ZodType)) return [description];
  const schema = z.toJSONSchema(inputSchema, { io: "input", unrepresentable: "any" });
  return [description, ...stringsIn(schema)];
};

const ours: string[] = [];
const states: unknown[] = [];
beforeAll(async () => {
  const requestContext = new RequestContext([["userId", "u"]]) as never;
  for (const agent of [cade, cadeDeductions]) {
    ours.push(String(await agent.getInstructions({ requestContext })));
    for (const tool of Object.values(await agent.listTools({ requestContext })))
      ours.push(...textOf(tool as Tool));
  }
  for (const tool of Object.values(ingestTools)) ours.push(...textOf(tool as Tool));
  for (const { skill } of topicSkills)
    ours.push(...[skill.name, skill.description, skill.instructions].map(String));
  ours.push(redactionRules("return"), redactionRules("deductions"));
  for (const id of ["alex", "becerra", "natael"]) {
    const { facts, decisions } = await loadScenario(id);
    const filing = { id, taxYear: 2025 };
    for (const some of [facts, []]) {
      const scenario = { filing, facts: some, assumptions: [], decisions: some && decisions };
      states.push(
        buildCaseStateForScenario(
          evaluateScenario({ ...scenario, authEmail: "owner@example.test" } as never),
        ),
      );
    }
  }
}, 60_000);

/* Where `names` are found in a text, beyond what the rules for new names find there. */
function sweptFrom(text: string, names: string[]) {
  const known = names.map((value) => ({ kind: "NAME" as const, value }));
  return knownNames(read(text), known).map(({ start, end }) => text.slice(start, end));
}

describe("our own text", () => {
  it("keeps every word, whoever is called by it", () => {
    const seen = new Set<string>();
    const swept = new Set<string>();
    for (const text of [...ours, ...states.flatMap(keysIn)]) {
      for (const { 0: run, index } of text.matchAll(/\p{L}{2,}/gu)) {
        /* "pendingFacts" is two words. */
        for (const part of run.matchAll(/\p{Lu}+(?!\p{Ll})|\p{Lu}?\p{Ll}+/gu)) {
          const [word] = part;
          /* What stands around a word counts only for a given name (knownNames.ts, inSentence). */
          if (word.length < 2 || (seen.has(word) && !isGiven(word.toLowerCase()))) continue;
          seen.add(word);
          const at = index + part.index;
          const around = text.slice(Math.max(0, at - 20), at + word.length + 20);
          const name = word[0].toUpperCase() + word.slice(1).toLowerCase();
          if (sweptFrom(around, [name]).includes(word)) swept.add(word);
        }
      }
    }
    expect(seen.size).toBeGreaterThan(2500);
    expect([...swept].filter((word) => !EXAMPLES.has(word))).toEqual([]);
  });

  it("keeps its phrases with a whole family of such names on file", () => {
    const family = "Grant Will Price Mobile May Long Page Rose Mark Bill Grace Hope Chase Pat";
    const more = "Young Brown White Green Case Cash Day Stone Banks Church Field Bond Roth Ira";
    const names = [...family.split(" "), ...more.split(" ")];
    const texts = [...ours, ...states.flatMap(stringsIn)];
    expect(texts.flatMap((text) => sweptFrom(text, names))).toEqual([]);
  });

  it("gives away no name that is none", () => {
    const found = ours.flatMap((text) => findIds(text).filter(({ kind }) => kind === "NAME"));
    expect(found.map(({ value }) => value).filter((value) => !EXAMPLES.has(value))).toEqual([]);
  });
});
