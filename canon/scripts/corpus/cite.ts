import { getBlock } from "../../src/db/corpusSearch";
import { isLawBlockId } from "../../src/law/lawIds";
import { readLaw } from "../../src/law/lawRead";
import type { Command } from "../lib/cli";
import { requireCorpus } from "./requireCorpus";

interface Passage {
  citation: string;
  text: string;
}

async function passageOf(blockId: string): Promise<Passage | null> {
  if (!isLawBlockId(blockId)) {
    await requireCorpus();
    return getBlock(blockId);
  }
  const reading = await readLaw(blockId);
  return reading && { citation: reading.citation, text: reading.blocks[0].text };
}

async function run(blockIds: string[]): Promise<void> {
  if (blockIds.length === 0) throw new Error("required: a block id (see --help)");
  const missing: string[] = [];
  for (const blockId of blockIds) {
    const passage = await passageOf(blockId);
    if (passage) console.log(`[${blockId}] ${passage.citation}\n${passage.text}\n`);
    else missing.push(blockId);
  }
  if (missing.length > 0) throw new Error(`no such block: ${missing.join(", ")}`);
}

export const citeCommand: Command = {
  name: "cite",
  summary: "Print the exact text of one or more blocks, to quote it or to check a quote",
  usage: "<blockId> [<blockId>…]",
  run,
};
