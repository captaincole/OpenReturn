import { useCallback, useLayoutEffect, useRef } from "react";

/**
 * Tells work that takes time whether the screen still shows what the work began with. Ask it
 * after each wait: a late answer must not replace what the person has opened since.
 */
export function useShown<T>(shown: T): (began: T) => boolean {
  const latest = useRef(shown);
  useLayoutEffect(() => {
    latest.current = shown;
  }, [shown]);
  return useCallback((began: T) => latest.current === began, []);
}
