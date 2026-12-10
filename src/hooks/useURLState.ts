import { useState, useEffect, useCallback } from "react";
import { readURLState, urlWithState } from "@/lib/url-state";

type URLStateKey = "city" | "mode" | "pollutant";

/**
 * U8 — URL State Persistence
 * Reads & writes a URL search param, keeping browser history in sync.
 * No router needed — uses native URLSearchParams + History API.
 */
export function useURLState(key: URLStateKey, defaultValue: string, values: readonly string[]) {
  const getFromURL = useCallback(
    () => readURLState(window.location.search, key, defaultValue, values),
    [key, defaultValue, values],
  );

  const [value, setValue] = useState<string>(getFromURL);

  const setValueAndURL = useCallback(
    (newValue: string) => {
      setValue(newValue);
      const current = new URL(window.location.href);
      const newURL = urlWithState(current, key, newValue, defaultValue);
      if (newURL !== current.pathname + current.search + current.hash) {
        window.history.pushState(window.history.state, "", newURL);
      }
    },
    [key, defaultValue],
  );

  // Sync on back/forward browser navigation
  useEffect(() => {
    const handler = () => setValue(getFromURL());
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, [getFromURL]);

  return [value, setValueAndURL] as const;
}
