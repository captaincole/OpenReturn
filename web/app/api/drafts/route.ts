import type { DraftsResponse } from "@/lib/formsList";
import { getOwnerFilingForYear, latestInputWriteAt, listDrafts } from "@/lib/serverDb";
import { getUserSession } from "@/lib/session";
import { NextResponse } from "next/server";

const DEMO_TAX_YEAR = 2025;

export async function GET() {
  const session = await getUserSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const filing = await getOwnerFilingForYear(session.userId, DEMO_TAX_YEAR);
  const [drafts, inputsChangedAt] = await Promise.all([
    listDrafts(filing.id),
    latestInputWriteAt(filing.id),
  ]);
  const body: DraftsResponse = { drafts, inputsChangedAt };
  return NextResponse.json(body);
}
