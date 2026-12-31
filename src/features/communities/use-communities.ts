import { useCallback, useEffect, useState } from "react";

import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";

import { fetchCommunities, type SortedCommunities } from "./my-communities-api";

// All communities for the tab and its search. A failed quiet reload keeps what is on screen.
export function useCommunities(userId: string) {
  const [data, setData] = useState<SortedCommunities | null>(null);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    const result = await fetchCommunities(userId);
    setFailed(result === null);
    if (result !== null) setData(result);
  }, [userId]);

  useEffect(() => {
    let active = true;
    void fetchCommunities(userId).then((result) => {
      if (!active) return;
      setFailed(result === null);
      if (result !== null) setData(result);
    });
    return () => {
      active = false;
    };
  }, [userId]);
  useRefreshOnReturn(refresh, { failed });

  const retry = useCallback(() => {
    setFailed(false);
    void refresh();
  }, [refresh]);

  return { data, failed, outOfDate: failed && data !== null, refresh, retry };
}
