import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { AppState } from "react-native";

import { supabase } from "@/lib/supabase";

// Calls `onChange` when the database reports a change to this round's solves or entries or to any
// round of the Cubemeet (it started, it was completed, one was added), and when the app comes back to
// the foreground (events can be missed in the background). It listens only while the screen is in
// view. Bursts are joined into one call.
//
// Realtime filters inserts and updates by round. A delete cannot be filtered by round (Realtime
// does not apply filters or row level security to deletes), so any delete on these tables
// triggers one read; deletes are rare.
export function useRoundLive(cubemeetId: string, roundId: string | null, onChange: () => void) {
  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setTimeout> | null = null;
      const ping = () => {
        if (timer !== null) clearTimeout(timer);
        timer = setTimeout(() => {
          timer = null;
          onChange();
        }, 300);
      };
      // On its own channel: if it fails, the times still arrive.
      const rounds = supabase
        .channel("rounds:" + cubemeetId)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "cubemeet_rounds",
            filter: "cubemeet_id=eq." + cubemeetId,
          },
          ping,
        )
        .subscribe();
      const filter = "round_id=eq." + roundId;
      const channel =
        roundId === null
          ? null
          : supabase
              .channel("round:" + roundId)
              .on(
                "postgres_changes",
                { event: "INSERT", schema: "public", table: "cubemeet_solves", filter },
                ping,
              )
              .on(
                "postgres_changes",
                { event: "UPDATE", schema: "public", table: "cubemeet_solves", filter },
                ping,
              )
              .on(
                "postgres_changes",
                { event: "DELETE", schema: "public", table: "cubemeet_solves" },
                ping,
              )
              .on(
                "postgres_changes",
                { event: "INSERT", schema: "public", table: "cubemeet_round_entries", filter },
                ping,
              )
              .on(
                "postgres_changes",
                { event: "DELETE", schema: "public", table: "cubemeet_round_entries" },
                ping,
              )
              .subscribe();
      const appState = AppState.addEventListener("change", (state) => {
        if (state === "active") ping();
      });
      return () => {
        if (timer !== null) clearTimeout(timer);
        appState.remove();
        void supabase.removeChannel(rounds);
        if (channel) void supabase.removeChannel(channel);
      };
    }, [cubemeetId, roundId, onChange]),
  );
}
