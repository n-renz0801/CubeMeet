import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";

import { useSession } from "@/features/auth/auth-provider";
import { noteChange } from "@/lib/changes";
import { supabase } from "@/lib/supabase";

import { fetchUnreadCount } from "./notifications-api";

type NotificationsContextValue = {
  // Unread notifications of the signed-in person; 0 when signed out or not loaded yet.
  unreadCount: number;
  // Goes up by one whenever the database reports a change to this person's notifications (or
  // the app comes back to the foreground). The Notifications screen reloads its list on it.
  changeTick: number;
  // Reloads the unread count now (call it after marking, deleting or clearing).
  refresh: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue>({
  unreadCount: 0,
  changeTick: 0,
  refresh: () => {},
});

// The count is stored with the user it belongs to, so after a sign-out and a sign-in as someone
// else the old number is never shown.
type UnreadState = { userId: string | null; count: number };

// Keeps the bell's unread count current for the whole app: one count query, then a Realtime
// subscription to this person's notification rows (the table is in the supabase_realtime
// publication, migration 20261209090000, and row level security limits what arrives).
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  const [unread, setUnread] = useState<UnreadState>({ userId: null, count: 0 });
  const [changeTick, setChangeTick] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    fetchUnreadCount(userId).then((count) => {
      if (!cancelled && count !== null) setUnread({ userId, count });
    });
    return () => {
      cancelled = true;
    };
  }, [userId, changeTick, refreshTick]);

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        () => {
          noteChange();
          setChangeTick((tick) => tick + 1);
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  // Events can be missed while the app is in the background, so reload when it comes back.
  useEffect(() => {
    if (!userId) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      noteChange();
      setChangeTick((tick) => tick + 1);
    });
    return () => subscription.remove();
  }, [userId]);

  const refresh = useCallback(() => setRefreshTick((tick) => tick + 1), []);

  const value = useMemo<NotificationsContextValue>(
    () => ({
      unreadCount: userId !== null && unread.userId === userId ? unread.count : 0,
      changeTick,
      refresh,
    }),
    [userId, unread, changeTick, refresh],
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useUnreadNotifications(): NotificationsContextValue {
  return useContext(NotificationsContext);
}
