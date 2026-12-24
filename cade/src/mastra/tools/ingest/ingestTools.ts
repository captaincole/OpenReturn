import { ToolSearchProcessor, type ToolSearchProcessorOptions } from "@mastra/core/processors";
import { withIdTokens } from "../../redact/withIdTokens";
import { topicSkills } from "../../skills";

export const ingestToolSet = new Set<{ id: string }>(
  topicSkills.flatMap((topic) => Object.values(topic.tools)),
);

/* Each behind the ID-token boundary (redact/withIdTokens.ts): tokens in, real numbers to the tool. */
export const ingestTools = Object.fromEntries(
  [...ingestToolSet].map((tool) => [tool.id, withIdTokens(tool as { id: string })]),
);

/*
 * The ingest tools stay out of the prompt until Cade loads one by name
 * (`load_tool`); each skill names its tools. "context" storage: a tool is
 * loaded while its `load_tool` result is in the conversation, so the loaded
 * set follows the thread's messages and survives a restart.
 */
export const ingestToolLoader = () =>
  new ToolSearchProcessor({
    /* The processor's type has no request context; each tool still validates its own. */
    tools: ingestTools as unknown as ToolSearchProcessorOptions["tools"],
    storage: "context",
  });

/* Twice the SDK's 4,096: a 20-trade ingest-1099-b call is about 4,300 tokens. */
export const INGEST_MAX_OUTPUT_TOKENS = 8192;
