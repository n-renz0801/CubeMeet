import { Platform } from "react-native";

import type { CommunityDetail } from "@/features/communities/community-detail-api";
import type { CubemeetRole } from "@/features/cubemeets/cubemeet-access";
import type { CubemeetRecord } from "@/features/cubemeets/cubemeets-api";
import { shortWhen } from "@/features/cubemeets/when-text";

// Where the web version lives. The one place for this address: R18 puts it online and confirms the name.
const SITE = "https://cubemeet.expo.app";

// What a Share sheet shares.
export type ShareTarget = {
  kind: "cubemeet" | "community";
  id: string;
  name: string;
  // "Sat 9 Jan, 6 PM", or null for a community and without a date.
  when: string | null;
  // Private ones have a link with a code; the others share the address of their page.
  isPrivate: boolean;
};

function site(): string {
  return Platform.OS === "web" ? window.location.origin : SITE;
}

// Never an id in the path: the web version is made of fixed files and can't open such an address directly.
export function pageLink({ kind, id }: Pick<ShareTarget, "kind" | "id">): string {
  return site() + "/" + kind + "?id=" + encodeURIComponent(id);
}

export function codeLink(code: string): string {
  return site() + "/join?code=" + encodeURIComponent(code);
}

export function shareOfCubemeet(
  cubemeet: Pick<CubemeetRecord, "id" | "name" | "dates" | "location" | "isPrivate">,
): ShareTarget {
  return {
    kind: "cubemeet",
    id: cubemeet.id,
    name: cubemeet.name.trim() || "Untitled Cubemeet",
    when: shortWhen(cubemeet.dates, cubemeet.location),
    isPrivate: cubemeet.isPrivate,
  };
}

export function shareOfCommunity(
  community: Pick<CommunityDetail, "id" | "name" | "membershipType">,
): ShareTarget {
  return {
    kind: "community",
    id: community.id,
    name: community.name,
    when: null,
    isPrivate: community.membershipType === "private",
  };
}

// Everyone shares a public one. A private one only its organizers or its owner; the database checks it.
export function canShareCubemeet(cubemeet: { isPrivate: boolean }, role: CubemeetRole): boolean {
  return !cubemeet.isPrivate || role !== "visitor";
}

export function canShareCommunity({
  membershipType,
  relation,
}: Pick<CommunityDetail, "membershipType" | "relation">): boolean {
  return membershipType !== "private" || relation === "owner";
}
