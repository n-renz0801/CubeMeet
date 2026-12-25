import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { supabase } from "@/lib/supabase";

import { savedText } from "./date-labels";

// A Cubemeet the person has started and not made live.
export type Draft = {
  id: string;
  // Empty when it has no name yet.
  name: string;
  // Relative text for the last save, for example "2m ago".
  savedLabel: string;
};

export type DraftsState =
  { kind: "loading" } | { kind: "error" } | { kind: "ready"; items: Draft[] };

export function draftTitle(draft: { name: string }): string {
  return draft.name.trim() === "" ? "Untitled Cubemeet" : draft.name;
}

// The signed-in person's own drafts, newest saved first.
async function fetchMyDrafts(): Promise<DraftsState> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) return { kind: "error" };
    const { data, error } = await supabase
      .from("cubemeets")
      .select("id, name, updated_at")
      .eq("creator_id", userId)
      .eq("status", "draft")
      .order("updated_at", { ascending: false });
    if (error || !data) return { kind: "error" };
    const now = Date.now();
    return {
      kind: "ready",
      items: data.map((row) => ({
        id: row.id,
        name: row.name,
        savedLabel: savedText(row.updated_at, now),
      })),
    };
  } catch {
    return { kind: "error" };
  }
}

// Loads the drafts each time the screen comes into focus. The old list stays on screen while it
// reloads and when that fails (`outOfDate`). `refresh` reads them again, `retry` shows the loading state again. `removeLocal` drops a row after a delete.
export function useMyDrafts(signedIn: boolean) {
  const [state, setState] = useState<DraftsState>({ kind: "loading" });
  const [failed, setFailed] = useState(false);

  const apply = useCallback((next: DraftsState) => {
    setFailed(next.kind === "error");
    setState((current) => (next.kind === "error" && current.kind === "ready" ? current : next));
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!signedIn) return undefined;
      let active = true;
      void fetchMyDrafts().then((next) => {
        if (active) apply(next);
      });
      return () => {
        active = false;
      };
    }, [signedIn, apply]),
  );

  const refresh = useCallback(async () => {
    if (signedIn) apply(await fetchMyDrafts());
  }, [signedIn, apply]);

  const retry = useCallback(() => {
    setState({ kind: "loading" });
    void refresh();
  }, [refresh]);

  const removeLocal = useCallback((id: string) => {
    setState((current) =>
      current.kind === "ready"
        ? { kind: "ready", items: current.items.filter((item) => item.id !== id) }
        : current,
    );
  }, []);

  // Signed out: nothing to load, so an empty list rather than a spinner that never ends.
  const shown: DraftsState = signedIn ? state : { kind: "ready", items: [] };
  return {
    state: shown,
    outOfDate: failed && shown.kind === "ready",
    refresh,
    retry,
    removeLocal,
  };
}
