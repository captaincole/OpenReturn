/*
 * Requested actions: what Cade asks the taxpayer to do outside the chat. The
 * web app shows each as a card. Today there is one kind, a document to upload.
 * Each row records the conversation that made it, and the web app shows the
 * card next to that conversation only.
 */

import { isAttachmentFactKey } from "@openreturn/engine/facts";
import type { Conversation } from "../threads";
import { asStr, ensureAppSchema, getAppDb, nowIso, type Scope } from "./appDb";

/* A card the taxpayer still sees: not uploaded yet, or uploaded and not read yet. */
const WAITING = `status IN ('open','processing')`;

const UPLOAD_ACCEPT = "application/pdf,image/png,image/jpeg,image/webp";

export interface UploadRequest {
  conversation: Conversation;
  taxYear: number;
  documentType: string;
  title: string;
  detail: string;
}

interface WaitingCard {
  id: string;
  conversation: string;
  title: string;
  status: string;
}

/* The waiting cards of one document type, newest first; in one conversation when it is named. */
async function waitingCards(
  scope: Scope,
  documentType: string,
  conversation?: Conversation,
): Promise<WaitingCard[]> {
  const res = await getAppDb().execute({
    sql: `SELECT id, conversation, title, status FROM requested_actions
          WHERE filing_id = ? AND user_id = ? AND lower(document_type) = lower(?)
            AND ${WAITING} ${conversation ? "AND conversation = ?" : ""}
          ORDER BY created_at DESC`,
    args: [scope.filingId, scope.userId, documentType, ...(conversation ? [conversation] : [])],
  });
  return res.rows.map((row) => ({
    id: asStr(row.id),
    conversation: asStr(row.conversation),
    title: asStr(row.title),
    status: asStr(row.status),
  }));
}

/* A title as a card key: case and runs of spaces do not make two cards. */
const titleKey = (title: string): string =>
  title.trim().toLowerCase().split(" ").filter(Boolean).join(" ");

/*
 * The waiting card this request repeats. A document type can name several
 * documents (a W-2 from each employer), and the title names the issuer, so a
 * card is its type and its title. An attachment key names one document by
 * itself, so its card is the key alone.
 */
function cardRepeated(cards: WaitingCard[], request: UploadRequest): WaitingCard | undefined {
  if (isAttachmentFactKey(request.documentType)) return cards[0];
  const wanted = titleKey(request.title);
  return cards.find((card) => titleKey(card.title) === wanted);
}

/* One waiting card per document in a conversation: a repeat call returns that card. */
export async function requestUpload(
  scope: Scope,
  request: UploadRequest,
): Promise<{ id: string; requested: boolean }> {
  await ensureAppSchema();
  const db = getAppDb();
  const cards = await waitingCards(scope, request.documentType, request.conversation);
  const repeated = cardRepeated(cards, request);
  if (repeated) return { id: repeated.id, requested: false };

  const id = crypto.randomUUID();
  await db.execute({
    sql: `INSERT INTO requested_actions
            (id, user_id, filing_id, tax_year, conversation, kind, title, detail,
             document_type, accept_pattern, status, created_at)
          VALUES (?, ?, ?, ?, ?, 'upload', ?, ?, ?, ?, 'open', ?)`,
    args: [
      id,
      scope.userId,
      scope.filingId,
      request.taxYear,
      request.conversation,
      request.title,
      request.detail,
      request.documentType,
      UPLOAD_ACCEPT,
      nowIso(),
    ],
  });
  return { id, requested: true };
}

/*
 * The cards one document closes, in one conversation. A card the taxpayer
 * uploaded through is processing: it names the document, so only it closes,
 * and the other cards of the type still wait for their documents. With no
 * such card the code cannot tell which document came, so every card of the
 * type closes.
 */
function cardsClosedIn(cards: WaitingCard[]): WaitingCard[] {
  const uploadedThrough = cards.filter((card) => card.status === "processing");
  return uploadedThrough.length > 0 ? uploadedThrough : cards;
}

/*
 * The document is in. Both conversations read its facts, so its cards close
 * in both. Returns how many cards closed.
 */
export async function resolveUploads(scope: Scope, documentType: string): Promise<number> {
  await ensureAppSchema();
  const cards = await waitingCards(scope, documentType);
  const conversations = [...new Set(cards.map((card) => card.conversation))];
  const closing = conversations.flatMap((conversation) =>
    cardsClosedIn(cards.filter((card) => card.conversation === conversation)),
  );
  if (closing.length === 0) return 0;
  const res = await getAppDb().execute({
    sql: `UPDATE requested_actions SET status = 'resolved', resolved_at = ?
          WHERE filing_id = ? AND user_id = ? AND ${WAITING}
            AND id IN (${closing.map(() => "?").join(", ")})`,
    args: [nowIso(), scope.filingId, scope.userId, ...closing.map((card) => card.id)],
  });
  return res.rowsAffected;
}

/*
 * The document the taxpayer uploaded with a card for this document type, in
 * either conversation: the newest card that is processing and names one.
 * The web app writes the id from the browser, so the caller must check that
 * the document belongs to this filing before it uses the id.
 */
export async function uploadedForCard(scope: Scope, documentType: string): Promise<string | null> {
  await ensureAppSchema();
  const res = await getAppDb().execute({
    sql: `SELECT resolved_document_id FROM requested_actions
          WHERE filing_id = ? AND user_id = ?
            AND lower(document_type) = lower(?) AND status = 'processing'
            AND resolved_document_id IS NOT NULL
          ORDER BY created_at DESC LIMIT 1`,
    args: [scope.filingId, scope.userId, documentType],
  });
  return res.rows.length > 0 ? asStr(res.rows[0].resolved_document_id) : null;
}

/* The conversation no longer needs what it asked for. Returns how many cards closed. */
export async function dismissRequests(scope: Scope, conversation: Conversation): Promise<number> {
  await ensureAppSchema();
  const res = await getAppDb().execute({
    sql: `UPDATE requested_actions SET status = 'dismissed', resolved_at = ?
          WHERE filing_id = ? AND user_id = ? AND conversation = ? AND ${WAITING}`,
    args: [nowIso(), scope.filingId, scope.userId, conversation],
  });
  return res.rowsAffected;
}
