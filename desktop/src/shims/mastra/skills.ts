/* Stands in for @mastra/core/skills: a skill is its name, description and rules. */
export interface InlineSkill {
  name: string;
  description: string;
  instructions: string;
}

export function createSkill(skill: InlineSkill): InlineSkill {
  return skill;
}
