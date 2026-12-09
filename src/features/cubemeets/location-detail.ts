import type { LocationValue } from "./location-sheet";

// The muted detail line under the Location value: the address when a venue name is the value,
// "Physical" when the value is only a venue or an address, the meeting link for an online
// Cubemeet. Nothing when there is nothing more to say. Used by the Create rows and the Review.
export function locationDetail(value: LocationValue): string | null {
  if (value.type === "physical") {
    const venue = value.venue.trim();
    const address = value.address.trim();
    if (venue !== "" && address !== "") return address;
    return venue !== "" || address !== "" ? "Physical" : null;
  }
  if (value.type === "online") {
    const link = value.link.trim();
    return link !== "" ? link : null;
  }
  return null;
}
