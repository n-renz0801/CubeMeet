import { useCallback, useEffect, useState } from "react";

import { useSession } from "@/features/auth/auth-provider";

import { fetchCubemeet, type CubemeetRecord } from "./cubemeets-api";
import { fetchRegistration } from "./registration-api";

// Who may remove whom on the Participants screen (Phase 6 slice 6d). `canManage` is true for the
// creator and the organizers of an Upcoming or Ongoing Cubemeet (the same flag as the Registration
// card); `isCreator` is true when the signed-in person created the Cubemeet. Until both reads have
// arrived nobody may remove anyone, so no button shows by mistake. A failed re-read keeps what was
// known for the same person and Cubemeet. The database decides again when a removal is sent.

export type RemovalRights = {
  myId: string | null;
  canManage: boolean;
  isCreator: boolean;
  // Null until it is read.
  cubemeet: CubemeetRecord | null;
  // Reads both again (after a removal failed because the page was out of date).
  reload: () => void;
};

type Known = Pick<RemovalRights, "canManage" | "isCreator" | "cubemeet">;
const NOTHING: Known = { canManage: false, isCreator: false, cubemeet: null };

export function useRemovalRights(cubemeetId: string): RemovalRights {
  const { session } = useSession();
  const myId = session?.user.id ?? null;
  const key = cubemeetId + ":" + (myId ?? "");
  const [rights, setRights] = useState<Known & { key: string }>({ key, ...NOTHING });
  const [attempt, setAttempt] = useState(0);

  // State is set inside the promise callback (a lint rule).
  useEffect(() => {
    let active = true;
    void Promise.all([fetchRegistration(cubemeetId), fetchCubemeet(cubemeetId)]).then(
      ([registration, cubemeet]) => {
        if (!active) return;
        setRights((current) => {
          const known = current.key === key ? current : NOTHING;
          return {
            key,
            canManage: registration.ok ? registration.registration.canManage : known.canManage,
            isCreator: cubemeet.ok
              ? myId !== null && cubemeet.cubemeet.creatorId === myId
              : known.isCreator,
            cubemeet: cubemeet.ok ? cubemeet.cubemeet : known.cubemeet,
          };
        });
      },
    );
    return () => {
      active = false;
    };
  }, [cubemeetId, myId, key, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  const { canManage, isCreator, cubemeet } = rights;
  return { myId, canManage, isCreator, cubemeet, reload };
}
