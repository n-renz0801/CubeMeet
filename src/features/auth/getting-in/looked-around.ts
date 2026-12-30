import { useSession } from "@/features/auth/auth-provider";

// "Look around" on the first screen: Home stays open for a visitor until the app starts again. Only in
// memory, so the first screen comes back the next time.
let lookedAround = false;

export function lookAround() {
  lookedAround = true;
}

export function hasLookedAround(): boolean {
  return lookedAround;
}

// Without an account the first screen comes first, until "Look around" is chosen.
export function useFirstScreenFirst(): boolean {
  const { session, isLoading } = useSession();
  return !isLoading && !session && !hasLookedAround();
}
