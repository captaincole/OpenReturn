"use client";

import { fetchTokenValues, unknownTokens, type TokenValues } from "@/lib/tokens";
import { useEffect, useRef, useState } from "react";

/*
 * What the page shows for the tokens in `text`, or null when this filing has
 * none: REDACT_IDS is off and nothing is left from a time it was on. One request
 * when the page opens, and one more for a token that is new since then; a token
 * with no value after that has none.
 */
export function useTokenValues(redacting: boolean, text: string): TokenValues | null {
  const [values, setValues] = useState<TokenValues | null>(null);
  const [requests, setRequests] = useState(0);
  const busy = useRef(false);
  const asked = useRef(new Set<string>());

  async function load() {
    busy.current = true;
    try {
      setValues(await fetchTokenValues());
    } catch (err) {
      console.warn("[tokens] fetch failed:", err);
    } finally {
      busy.current = false;
      setRequests((count) => count + 1);
    }
  }

  const unused = !redacting && values !== null && Object.keys(values).length === 0;
  const known = unused ? null : (values ?? {});
  const unknown = known ? unknownTokens(text, known).join(" ") : "";

  useEffect(() => {
    if (busy.current) return;
    const fresh = unknown.split(" ").filter((token) => token && !asked.current.has(token));
    if (requests > 0 && fresh.length === 0) return;
    for (const token of fresh) asked.current.add(token);
    void load();
  }, [unknown, requests]);

  return known;
}
