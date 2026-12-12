/*
 * Unified Thread & Working Memory store inside app.db.
 * Completely eliminates mastra.db — all user state (facts, decisions, chat threads,
 * tool calls, working memory plan) lives in a single portable SQLite file.
 */

import { z } from "zod";
import type { DbAdapter } from "../kernel/types";

export const planItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.enum(["todo", "doing", "done"]),
  note: z.string().optional(),
});
export type PlanItem = z.infer<typeof planItemSchema>;

export const workingMemorySchema = z.object({
  plan: z.array(planItemSchema).default([]),
});
export type WorkingMemory = z.infer<typeof workingMemorySchema>;

export interface StoredMessage {
  id: string;
  threadId: string;
  role: "user" | "assistant" | "tool";
  content: string;
  toolCallsJson: string | null;
  toolCallId: string | null;
  toolName: string | null;
  createdAt: string;
}

export class ThreadMemoryStore {
  constructor(private readonly db: DbAdapter) {}

  async ensureTables(): Promise<void> {
    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS desktop_threads (
        id TEXT PRIMARY KEY,
        filing_id TEXT NOT NULL,
        conversation TEXT NOT NULL,
        loaded_tools_json TEXT NOT NULL DEFAULT '[]',
        working_memory_json TEXT NOT NULL DEFAULT '{"plan":[]}',
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      )
    `);
    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS desktop_messages (
        id TEXT PRIMARY KEY,
        thread_id TEXT NOT NULL REFERENCES desktop_threads(id) ON DELETE CASCADE,
        role TEXT NOT NULL CHECK (role IN ('user','assistant','tool')),
        content TEXT NOT NULL,
        tool_calls_json TEXT,
        tool_call_id TEXT,
        tool_name TEXT,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      )
    `);
    await this.db.execute(
      `CREATE INDEX IF NOT EXISTS idx_desktop_messages_thread ON desktop_messages(thread_id, created_at)`,
    );
  }

  async ensureThread(threadId: string, filingId: string, conversation: string): Promise<void> {
    await this.db.execute(
      `INSERT OR IGNORE INTO desktop_threads (id, filing_id, conversation) VALUES (?, ?, ?)`,
      [threadId, filingId, conversation],
    );
  }

  async appendMessage(msg: Omit<StoredMessage, "createdAt">): Promise<void> {
    await this.db.execute(
      `INSERT INTO desktop_messages (id, thread_id, role, content, tool_calls_json, tool_call_id, tool_name)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        msg.id,
        msg.threadId,
        msg.role,
        msg.content,
        msg.toolCallsJson,
        msg.toolCallId,
        msg.toolName,
      ],
    );
  }

  async listMessages(threadId: string): Promise<StoredMessage[]> {
    const rows = await this.db.query(
      `SELECT id, thread_id, role, content, tool_calls_json, tool_call_id, tool_name, created_at
       FROM desktop_messages WHERE thread_id = ? ORDER BY created_at ASC, rowid ASC`,
      [threadId],
    );
    return rows.map((row) => ({
      id: String(row.id),
      threadId: String(row.thread_id),
      role: String(row.role) as StoredMessage["role"],
      content: String(row.content ?? ""),
      toolCallsJson: row.tool_calls_json == null ? null : String(row.tool_calls_json),
      toolCallId: row.tool_call_id == null ? null : String(row.tool_call_id),
      toolName: row.tool_name == null ? null : String(row.tool_name),
      createdAt: String(row.created_at ?? ""),
    }));
  }

  async getWorkingMemory(threadId: string): Promise<WorkingMemory> {
    const rows = await this.db.query(
      `SELECT working_memory_json FROM desktop_threads WHERE id = ? LIMIT 1`,
      [threadId],
    );
    if (rows.length === 0) return { plan: [] };
    const parsed = JSON.parse(String(rows[0].working_memory_json ?? '{"plan":[]}'));
    return workingMemorySchema.parse(parsed);
  }

  async setWorkingMemory(threadId: string, memory: WorkingMemory): Promise<void> {
    const validated = workingMemorySchema.parse(memory);
    await this.db.execute(
      `UPDATE desktop_threads
       SET working_memory_json = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
       WHERE id = ?`,
      [JSON.stringify(validated), threadId],
    );
  }

  /** Persists lazily loaded tool names so they survive app restarts just like Mastra's context storage. */
  async getLoadedTools(threadId: string): Promise<Set<string>> {
    const rows = await this.db.query(
      `SELECT loaded_tools_json FROM desktop_threads WHERE id = ? LIMIT 1`,
      [threadId],
    );
    if (rows.length === 0) return new Set();
    const arr = JSON.parse(String(rows[0].loaded_tools_json ?? "[]")) as string[];
    return new Set(arr);
  }

  async setLoadedTools(threadId: string, names: ReadonlySet<string>): Promise<void> {
    await this.db.execute(
      `UPDATE desktop_threads
       SET loaded_tools_json = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
       WHERE id = ?`,
      [JSON.stringify(Array.from(names)), threadId],
    );
  }
}
