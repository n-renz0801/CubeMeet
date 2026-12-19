import { useCallback, useEffect, useState } from "react";

import {
  fetchRegistration,
  type FetchRegistrationResult,
  type Registration,
} from "./registration-api";

export type RegistrationLoad =
  { kind: "loading" } | { kind: "error" } | { kind: "ready"; registration: Registration };

// Loads how registration stands for one Cubemeet. `refreshKey` changes when the page reloads (for
// example after coming back from Edit), which reads the state again. What is shown stays on screen
// until the new copy arrives, and a failed re-read keeps the old copy. `refresh` re-reads after
// the person registers or withdraws; `retry` is for the failed first load.
export function useRegistration(cubemeetId: string, refreshKey: number) {
  const [load, setLoad] = useState<RegistrationLoad>({ kind: "loading" });
  const [retryKey, setRetryKey] = useState(0);

  const apply = useCallback((result: FetchRegistrationResult) => {
    setLoad((previous) =>
      result.ok
        ? { kind: "ready", registration: result.registration }
        : previous.kind === "ready"
          ? previous
          : { kind: "error" },
    );
  }, []);

  // State is set inside the promise callback (a lint rule).
  useEffect(() => {
    let active = true;
    void fetchRegistration(cubemeetId).then((result) => {
      if (active) apply(result);
    });
    return () => {
      active = false;
    };
  }, [cubemeetId, refreshKey, retryKey, apply]);

  const refresh = useCallback(async () => {
    apply(await fetchRegistration(cubemeetId));
  }, [cubemeetId, apply]);

  const retry = useCallback(() => {
    setLoad({ kind: "loading" });
    setRetryKey((key) => key + 1);
  }, []);

  return { load, refresh, retry };
}
