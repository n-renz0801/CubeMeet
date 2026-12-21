import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { rememberSession } from "@/features/auth/account-store";
import { supabase } from "@/lib/supabase";

type AuthState = {
  session: Session | null;
  // True until the saved session has been read once at startup.
  isLoading: boolean;
};

const AuthContext = createContext<AuthState>({ session: null, isLoading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data.session);
      })
      .catch(() => {
        // A failed read behaves like signed out; the person can log in again.
        if (active) setSession(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    // Only set state in this callback. Calling other Supabase methods inside it can deadlock.
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setIsLoading(false);
      // Storage only, no Supabase calls. A failed save just leaves the account out of the list.
      if (nextSession) rememberSession(nextSession).catch(() => {});
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({ session, isLoading }), [session, isLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useSession(): AuthState {
  return useContext(AuthContext);
}
