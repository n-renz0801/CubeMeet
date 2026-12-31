// Counts what may have changed since something was read: everything this app writes (`supabase.ts`) and
// every notification that comes in. A tab reads again when the count has moved (`useRefreshOnReturn`).

let changes = 0;

export const changeCount = () => changes;

export function noteChange() {
  changes += 1;
}

// Database functions that only read. Any other one counts as a change.
const READS = /\/rest\/v1\/rpc\/(list_|get_|search_users|preview_share_link|username_available)/;
const WRITTEN = /\/(rest|storage|functions)\/v1\//;

// A fetch that counts what it writes. When it is sent and when it is answered: a read in between may
// have come too early.
export const countingFetch: typeof fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
  const writes = method !== "GET" && method !== "HEAD" && WRITTEN.test(url) && !READS.test(url);
  if (!writes) return fetch(input, init);
  noteChange();
  try {
    return await fetch(input, init);
  } finally {
    noteChange();
  }
};
