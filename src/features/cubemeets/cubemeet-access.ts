import type { CubemeetStatus } from "./cubemeets-api";

export type CubemeetRole = "creator" | "organizer" | "visitor";

// What a person may do with a Cubemeet. This is the only place in the app that decides which
// management actions show; the database decides again on every write.
export type CubemeetAccess = {
  canEdit: boolean;
  canStart: boolean;
  canConclude: boolean;
  canDelete: boolean;
};

// The creator and the organizers run a Cubemeet until it is Concluded. Concluding and deleting are
// the creator's only, and a Concluded Cubemeet can still be deleted (PRD 5.12).
export function accessOf(status: CubemeetStatus, role: CubemeetRole): CubemeetAccess {
  const runs = role !== "visitor";
  const live = status === "upcoming" || status === "ongoing";
  return {
    canEdit: runs && live,
    canStart: runs && status === "upcoming",
    canConclude: role === "creator" && status === "ongoing",
    canDelete: role === "creator",
  };
}
