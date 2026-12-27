import { useEffect, useState } from "react";

const secondsSince = (startedAt: number | null) =>
  startedAt === null ? 0 : Math.max(0, Math.round((Date.now() - startedAt) / 1000));

/** The seconds since the work began, so a long model call does not look stuck. */
export function useElapsedSeconds(startedAt: number | null): number {
  const [elapsed, setElapsed] = useState(() => secondsSince(startedAt));
  useEffect(() => {
    setElapsed(secondsSince(startedAt));
    if (startedAt === null) return;
    const timer = setInterval(() => setElapsed(secondsSince(startedAt)), 1000);
    return () => clearInterval(timer);
  }, [startedAt]);
  return elapsed;
}
