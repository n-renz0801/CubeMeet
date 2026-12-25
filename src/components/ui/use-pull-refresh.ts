import { useState } from "react";

// Pull to refresh. Spread the result into `Screen`. `read` reads the data of the screen again and
// settles when it is done, also when it failed.
export function usePullRefresh(read: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);

  function onRefresh() {
    setRefreshing(true);
    void read().finally(() => setRefreshing(false));
  }

  return { refreshing, onRefresh };
}
