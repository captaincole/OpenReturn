import { topicSkills } from "../../skills";

/*
 * The tools that read a document or record an activity. They stay out of the prompt until Cade
 * loads one by name (`load_tool`); each skill names its tools.
 */
export const ingestToolSet = new Set<{ id: string }>(
  topicSkills.flatMap((topic) => Object.values(topic.tools)),
);

export const ingestTools = Object.fromEntries([...ingestToolSet].map((tool) => [tool.id, tool]));
