/*
 * Mastra-free Tool & Skill Registry.
 * Replaces @mastra/core/tools, @mastra/core/skills, and ToolSearchProcessor (~110 LOC).
 *
 * Notice how easy this is for a user + coding LLM to extend:
 * adding a new tax document or workflow skill is just adding one plain TS/Markdown object.
 */

import { z } from "zod";

export interface ToolContext {
  filingId: string;
  taxYear: number;
  userId: string;
}

export interface AgentTool<TInput extends z.ZodType = z.ZodType> {
  name: string;
  description: string;
  inputSchema: TInput;
  /** Lazy tools stay out of the LLM prompt until activated via `load_tool`. */
  lazy?: boolean;
  execute(input: z.infer<TInput>, ctx: ToolContext): Promise<unknown>;
}

export interface TopicSkill {
  name: string;
  description: string;
  /** Tool names this skill recommends loading via `load_tool`. */
  tools: string[];
  /** Full rules loaded on demand via `load_skill` (keeps base prompt small & customizable). */
  instructions: string;
}

export interface ToolJsonSchema {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

/** Converts a Zod v4 schema to JSON Schema for Anthropic/OpenAI/Gemini tool calling. */
export function zodToParameters(schema: z.ZodType): Record<string, unknown> {
  const json = z.toJSONSchema(schema, { target: "draft-2020-12" }) as Record<string, unknown>;
  const { $schema: _ignored, ...rest } = json;
  return rest;
}

export class ToolAndSkillRegistry {
  private readonly tools = new Map<string, AgentTool>();
  private readonly skills = new Map<string, TopicSkill>();

  registerTool<T extends z.ZodType>(tool: AgentTool<T>): this {
    this.tools.set(tool.name, tool as unknown as AgentTool);
    return this;
  }

  registerSkill(skill: TopicSkill): this {
    this.skills.set(skill.name, skill);
    return this;
  }

  getTool(name: string): AgentTool | undefined {
    return this.tools.get(name);
  }

  getSkill(name: string): TopicSkill | undefined {
    return this.skills.get(name);
  }

  listSkills(): TopicSkill[] {
    return Array.from(this.skills.values());
  }

  /** Renders the compact 1-line-per-skill index injected into Cade's base system prompt. */
  renderSkillIndex(): string {
    if (this.skills.size === 0) return "";
    const lines = this.listSkills().map(
      (skill) => `- \`${skill.name}\`: ${skill.description} (tools: ${skill.tools.join(", ") || "none"})`,
    );
    return [
      "## Available Skills (call `load_skill` when relevant, then `load_tool` for its tools)",
      ...lines,
    ].join("\n");
  }

  /**
   * Returns active tool schemas for the current step:
   * all non-lazy tools + built-in `load_skill` / `load_tool` + any lazily loaded tool names.
   */
  activeToolSchemas(loadedToolNames: ReadonlySet<string>): ToolJsonSchema[] {
    const active: AgentTool[] = [];
    for (const tool of this.tools.values()) {
      if (!tool.lazy || loadedToolNames.has(tool.name)) {
        active.push(tool);
      }
    }
    return active.map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: zodToParameters(tool.inputSchema),
    }));
  }

  /** Built-in meta-tools that replicate Mastra's Skill + ToolSearchProcessor behavior. */
  createMetaTools(loadedToolNames: Set<string>): AgentTool[] {
    const loadSkillTool: AgentTool = {
      name: "load_skill",
      description: "Load detailed rules for a specific tax document or topic by skill name.",
      inputSchema: z.object({
        name: z.string().describe("Exact skill name from the Available Skills list"),
      }),
      execute: async (raw) => {
        const { name } = raw as { name: string };
        const skill = this.skills.get(name);
        if (!skill) {
          return {
            error: `Unknown skill "${name}". Available: ${Array.from(this.skills.keys()).join(", ")}`,
          };
        }
        return {
          name: skill.name,
          recommendedTools: skill.tools,
          instructions: skill.instructions,
        };
      },
    };

    const loadToolTool: AgentTool = {
      name: "load_tool",
      description:
        "Activate one or more lazy ingest/recording tools by name so they become callable on the next step.",
      inputSchema: z.object({
        names: z.array(z.string()).min(1).describe("Tool names to activate"),
      }),
      execute: async (raw) => {
        const { names } = raw as { names: string[] };
        const loaded: string[] = [];
        const unknown: string[] = [];
        for (const name of names) {
          if (this.tools.has(name)) {
            loadedToolNames.add(name);
            loaded.push(name);
          } else {
            unknown.push(name);
          }
        }
        return { loaded, unknown };
      },
    };

    return [loadSkillTool, loadToolTool];
  }
}
