/*
 * Mastra-free Tool & Skill Registry.
 * Replaces @mastra/core/tools, @mastra/core/skills, and ToolSearchProcessor (~110 LOC).
 *
 * Notice how easy this is for a user + coding LLM to extend:
 * adding a new tax document or workflow skill is just adding one plain TS/Markdown object.
 */

import { z } from "zod";
import { RequestContext } from "../shims/mastra/requestContext";

/** Give Cade's tools the owner of the current return. */
export function requestContextFor(userId: string) {
  return new RequestContext({ userId, userEmail: null });
}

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

  toolNames(): string[] {
    return [...this.tools.keys()];
  }

  listSkills(): TopicSkill[] {
    return Array.from(this.skills.values());
  }

  /**
   * The lines Mastra adds to Cade's prompt: one per skill (loaded with `skill`)
   * and one per lazy tool (loaded with `load_tool`).
   */
  renderSkillIndex(): string {
    const parts: string[] = [];
    if (this.skills.size > 0) {
      parts.push(
        [
          "## Skills",
          "Activate a skill with the `skill` tool to load its full instructions.",
          ...this.listSkills().map((skill) => `- ${skill.name}: ${skill.description}`),
        ].join("\n"),
      );
    }
    const lazy = [...this.tools.values()].filter((tool) => tool.lazy);
    if (lazy.length > 0) {
      parts.push(
        [
          "The following tools are available to load. Call load_tool with a toolName or toolNames array to add one or more before using them.",
          "",
          "Available tools:",
          ...lazy.map((tool) => `- ${tool.name}: ${tool.description.split("\n")[0]}`),
        ].join("\n"),
      );
    }
    return parts.join("\n\n");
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

  /** Mastra's two meta-tools, with the same names and inputs: `skill` and `load_tool`. */
  createMetaTools(loadedToolNames: Set<string>): AgentTool[] {
    return [this.skillTool(), this.loadToolTool(loadedToolNames)];
  }

  private skillTool(): AgentTool {
    return {
      name: "skill",
      description:
        "Activate a skill to load its full instructions. You should activate skills proactively when they are relevant to the user's request without asking for permission first.",
      inputSchema: z.object({
        name: z.string().describe("The name of the skill to activate."),
      }),
      execute: async (raw) => {
        const { name } = raw as { name: string };
        const skill = this.skills.get(name);
        if (!skill) {
          return `Skill "${name}" not found. Available skills: ${Array.from(this.skills.keys()).join(", ")}`;
        }
        return `# ${skill.name}\n\n${skill.instructions}`;
      },
    };
  }

  private loadToolTool(loadedToolNames: Set<string>): AgentTool {
    return {
      name: "load_tool",
      description:
        "Load one or more tools into your context. Once loaded, tools will be available for use. Pass a single toolName or an array of toolNames to load multiple tools at once.",
      inputSchema: z.object({
        toolName: z.string().optional().describe("The exact name of a tool to load"),
        toolNames: z
          .array(z.string())
          .optional()
          .describe("Array of exact tool names to load in one call"),
      }),
      execute: async (raw) => {
        const { toolName, toolNames } = raw as { toolName?: string; toolNames?: string[] };
        const names = Array.from(new Set([...(toolNames ?? []), ...(toolName ? [toolName] : [])]));
        if (names.length === 0) {
          return {
            success: false,
            message: "You must provide either toolName (string) or toolNames (array) to load.",
          };
        }
        const loaded: string[] = [];
        const notFound: string[] = [];
        const alreadyLoaded: string[] = [];
        for (const name of names) {
          if (!this.tools.has(name)) notFound.push(name);
          else if (loadedToolNames.has(name)) alreadyLoaded.push(name);
          else {
            loadedToolNames.add(name);
            loaded.push(name);
          }
        }
        return {
          success: notFound.length === 0,
          message: `Loaded ${loaded.length} tool(s).${notFound.length ? ` Not found: ${notFound.join(", ")}.` : ""}`,
          loadedCount: loaded.length,
          loaded,
          notFound,
          alreadyLoaded,
        };
      },
    };
  }
}
