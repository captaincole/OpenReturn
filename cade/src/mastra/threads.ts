/* A return has two conversations, by name. A requested action records the one that made it. */
export const CONVERSATIONS = ["return", "deductions"] as const;
export type Conversation = (typeof CONVERSATIONS)[number];
