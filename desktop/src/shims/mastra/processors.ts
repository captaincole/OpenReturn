/*
 * Stands in for @mastra/core/processors. Cade's ingestTools.ts builds a
 * ToolSearchProcessor for its Mastra agent; the desktop loop has its own
 * `load_tool` (core/tools.ts), so this one is never run.
 */
export interface ToolSearchProcessorOptions {
  tools: Record<string, unknown>;
  storage?: string;
}

export class ToolSearchProcessor {
  constructor(readonly options: ToolSearchProcessorOptions) {}
}
