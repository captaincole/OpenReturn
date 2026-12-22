import { ACTIVITY_TAX_YEAR } from "@/lib/activity";
import { fetchTokens } from "@/lib/serverDb";
import { getUserSession } from "@/lib/session";
import { NextResponse } from "next/server";

/*
 * What the page shows for each token of the user's return (lib/tokens.ts). It is
 * read here and never asked of Cade, whose model must not see it, and no cache
 * may keep it.
 */
export async function GET() {
  const session = await getUserSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const tokens = await fetchTokens(session.userId, ACTIVITY_TAX_YEAR);
  return NextResponse.json({ tokens }, { headers: { "Cache-Control": "no-store" } });
}
