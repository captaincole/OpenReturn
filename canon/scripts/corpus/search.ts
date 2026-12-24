import { parseArgs } from "node:util";
import { hybridSearchRefDocs } from "../../src/db/corpusSearch";
import { parseJurisdictions, resolveJurisdictions } from "../../src/jurisdiction";
import type { SearchMode } from "../../src/law/lawSearch";
import type { Command } from "../lib/cli";
import { requireCorpus } from "./requireCorpus";

const MODES: SearchMode[] = ["fts", "vector", "hybrid"];

async function run(argv: string[]): Promise<void> {
  await requireCorpus();
  const { values, positionals } = parseArgs({
    args: argv,
    options: {
      limit: { type: "string", default: "5" },
      mode: { type: "string", default: "hybrid" },
      "doc-id": { type: "string" },
      jurisdiction: { type: "string" },
    },
    allowPositionals: true,
  });
  const query = positionals.join(" ").trim();
  const mode = MODES.find((known) => known === values.mode);
  if (!query || !mode) throw new Error("required: a query string, and --mode fts|vector|hybrid");

  const jurisdictions = values.jurisdiction
    ? parseJurisdictions(values.jurisdiction.split(","))
    : undefined;
  const hits = await hybridSearchRefDocs({
    query,
    limit: Math.max(1, Math.min(Number(values.limit), 25)),
    mode,
    docId: values["doc-id"],
    jurisdictions,
  });

  console.log(`query:   "${query}"`);
  console.log(`mode:    ${mode}`);
  console.log(`jurisdictions: ${resolveJurisdictions(jurisdictions).join(", ")}`);
  console.log(`results: ${hits.length}\n`);

  hits.forEach((hit, i) => {
    const kind = hit.blockType === "form_face" ? " (printed on the form)" : "";
    const chart = hit.blockType === "figure" ? " (a chart)" : "";
    console.log(`${i + 1}. ${hit.citation}${kind}${chart}  (score ${hit.score.toFixed(3)})`);
    console.log(`[${hit.blockId}]\n${hit.text}\n`);
  });
}

export const searchCommand: Command = {
  name: "search",
  summary: "Search the IRS and FTB texts as Canon does; prints each passage whole",
  usage: '"query"',
  options: [
    { flag: "--limit <n>", desc: "max results, 1–25 (default: 5)" },
    {
      flag: "--mode fts|vector|hybrid",
      desc: "retrieval mode; hybrid degrades to FTS when Ollama is unavailable (default: hybrid)",
    },
    { flag: "--doc-id <id>", desc: "restrict to one document, e.g. irs-1040-inst-2025" },
    {
      flag: "--jurisdiction <list>",
      desc: "search only these jurisdictions, comma-separated: federal, CA (default: all)",
    },
  ],
  run,
};
