/*
 * Thread ids. A filing has two conversations: the return, and the deductions
 * conversation next to it. The web app builds the same ids (web/lib/chatSession.ts):
 * there is no shared package yet.
 */

export const mainThreadId = (userId: string, year: number | string): string => `${userId}::${year}`;

export const deductionsThreadId = (userId: string, year: number | string): string =>
  `${mainThreadId(userId, year)}::deductions`;

/* Accept only one of this user's two canonical conversation ids. Ownership is checked in app.db. */
export function threadTaxYear(userId: string, threadId: string): number {
  const year = threadId.slice(mainThreadId(userId, "").length).split("::")[0];
  if (
    !/^\d{4}$/.test(year) ||
    (threadId !== mainThreadId(userId, year) && threadId !== deductionsThreadId(userId, year))
  ) {
    throw new Error("The thread does not belong to this user's return.");
  }
  return Number(year);
}

/* The two conversations by name. A requested action records the one that made it. */
export const CONVERSATIONS = ["return", "deductions"] as const;
export type Conversation = (typeof CONVERSATIONS)[number];
