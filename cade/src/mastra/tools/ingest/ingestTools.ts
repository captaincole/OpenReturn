import { ToolSearchProcessor, type ToolSearchProcessorOptions } from "@mastra/core/processors";
import { topicSkills } from "../../skills";
import type { TopicSkill } from "../../skills/topicSkill";

type LoadableTool = { id: string };

/*
 * Collects the tools registered across `skills` into one map for Mastra's
 * `ToolSearchProcessor`. Rejects conflicting registrations so two skills
 * cannot silently overwrite a tool key or reuse a tool id.
 */
export function collectSkillTools(
  skills: ReadonlyArray<TopicSkill<Record<string, LoadableTool>>>,
): Record<string, LoadableTool> {
  const collected: Record<string, LoadableTool> = {};
  const keyById = new Map<string, string>();
  for (const topic of skills) {
    for (const [key, tool] of Object.entries(topic.tools)) {
      const existing = collected[key];
      if (existing && existing !== tool) {
        throw new Error(`Duplicate skill tool key "${key}" (${existing.id} vs ${tool.id})`);
      }
      const existingKey = keyById.get(tool.id);
      if (existingKey && existingKey !== key) {
        throw new Error(`Tool id "${tool.id}" registered under both "${existingKey}" and "${key}"`);
      }
      if (existing && existing === tool) continue;
      const sameIdTool = existingKey ? collected[existingKey] : undefined;
      if (sameIdTool && sameIdTool !== tool) {
        throw new Error(`Duplicate tool id "${tool.id}" across distinct tool instances`);
      }
      collected[key] = tool;
      keyById.set(tool.id, key);
    }
  }
  return collected;
}

export const ingestTools = collectSkillTools(topicSkills);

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
