import type { CommunityChoice } from "./community-sheet";
import type { DatesValue } from "./dates-model";
import type { LocationValue } from "./location-sheet";

// Shell only (Phase 5, no database yet): the Review step puts what the person typed here just
// before it opens the Created screen, and that screen reads it. Real creation replaces this with
// the id of the new Cubemeet and a load from the database. Delete this file at the build.
export type CreatedCubemeet = {
  name: string;
  description: string;
  location: LocationValue;
  dates: DatesValue;
  community: CommunityChoice;
};

let created: CreatedCubemeet | null = null;

export function setCreatedCubemeet(value: CreatedCubemeet): void {
  created = value;
}

export function getCreatedCubemeet(): CreatedCubemeet | null {
  return created;
}
