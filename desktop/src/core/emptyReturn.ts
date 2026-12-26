import type { InStatement } from "@libsql/client";
import type { DesktopKernel } from "../kernel/types";

/** Writes a return back with nothing in it, to run in the transaction that deletes its rows. */
export async function emptyReturn(
  db: DesktopKernel["db"],
  filingId: string,
  ownerId: string,
): Promise<InStatement[]> {
  const [filing] = await db.query(`SELECT tax_year, status, created_at FROM filings WHERE id = ?`, [
    filingId,
  ]);
  if (!filing) return [];
  const { tax_year: taxYear, status, created_at: createdAt } = filing;
  return [
    {
      sql: `INSERT INTO filings (id, tax_year, status, created_at) VALUES (?, ?, ?, ?)`,
      args: [filingId, Number(taxYear), String(status), String(createdAt)],
    },
    {
      sql: `INSERT INTO filing_members (filing_id, user_id, role) VALUES (?, ?, 'owner')`,
      args: [filingId, ownerId],
    },
  ];
}
