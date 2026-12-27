import { z } from "zod";

/* What each tool needs to know about the person: the app puts it on every call. */
export const cadeRequestContextSchema = z.object({
  /** The user's id (app.db `users.id`). */
  userId: z.string().min(1),
  /** The user's email: the engine's authEmail enrichment. */
  userEmail: z.string(),
});
export type CadeRequestContext = z.infer<typeof cadeRequestContextSchema>;
