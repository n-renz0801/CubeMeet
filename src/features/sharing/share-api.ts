import { membershipTypeOf, type MembershipType } from "@/features/communities/communities-api";
import type { PageLoad } from "@/features/cubemeets/page-load";
import { toPublicCubemeet, type PublicCubemeet } from "@/features/cubemeets/public-cubemeet-api";
import { supabase } from "@/lib/supabase";

import { codeLink, pageLink, type ShareTarget } from "./links";

export type ShareLink = { url: string; isPrivate: boolean };

function argsOf({ kind, id }: ShareTarget) {
  return kind === "cubemeet" ? { p_cubemeet_id: id } : { p_community_id: id };
}

// Null when it could not be read.
export async function fetchShareLink(target: ShareTarget): Promise<ShareLink | null> {
  const open = { url: pageLink(target), isPrivate: false };
  if (!target.isPrivate) return open;
  try {
    const { data, error } = await supabase.rpc("get_share_link", argsOf(target));
    // It became public after this page was read.
    if (error?.message.includes("not_private")) return open;
    return error || !data ? null : { url: codeLink(data), isPrivate: true };
  } catch {
    return null;
  }
}

// A new code. The old one stops working.
export async function renewShareLink(target: ShareTarget): Promise<ShareLink | null> {
  try {
    const { data, error } = await supabase.rpc("renew_share_link", argsOf(target));
    return error || !data ? null : { url: codeLink(data), isPrivate: true };
  } catch {
    return null;
  }
}

export type OpenedLink =
  { kind: "ready"; to: Pick<ShareTarget, "kind" | "id"> } | { kind: "gone" } | { kind: "error" };

// For someone signed in: where the link leads. From now on they can open it without the link too.
export async function openShareLink(code: string): Promise<OpenedLink> {
  try {
    const { data, error } = await supabase.rpc("open_share_link", { p_code: code });
    if (error) return { kind: error.message.includes("link_not_found") ? "gone" : "error" };
    const row = data[0];
    if (row?.cubemeet_id) return { kind: "ready", to: { kind: "cubemeet", id: row.cubemeet_id } };
    if (row?.community_id)
      return { kind: "ready", to: { kind: "community", id: row.community_id } };
    return { kind: "gone" };
  } catch {
    return { kind: "error" };
  }
}

// A community for someone without an account: nothing about its people or Cubemeets.
export type PublicCommunity = {
  name: string;
  description: string;
  membershipType: MembershipType;
};

export async function fetchPublicCommunity(
  id: string,
): Promise<PageLoad<{ community: PublicCommunity }>> {
  if (id === "") return { kind: "notFound" };
  const { data, error } = await supabase.rpc("get_public_community", { p_community_id: id });
  if (error) return { kind: "error" };
  const row = data[0];
  if (!row) return { kind: "notFound" };
  return {
    kind: "ready",
    community: {
      name: row.name,
      description: row.description ?? "",
      membershipType: membershipTypeOf(row),
    },
  };
}

export type LinkPreview =
  { cubemeet: PublicCubemeet; community: null } | { cubemeet: null; community: PublicCommunity };

// What a link shows to someone without an account. Not found: an old or wrong one.
export async function fetchLinkPreview(code: string): Promise<PageLoad<LinkPreview>> {
  if (code === "") return { kind: "notFound" };
  const { data, error } = await supabase.rpc("preview_share_link", { p_code: code });
  if (error) return { kind: "error" };
  const row = data[0];
  if (!row) return { kind: "notFound" };
  if (row.cubemeet_id) {
    const cubemeet = toPublicCubemeet({ ...row, id: row.cubemeet_id });
    return cubemeet ? { kind: "ready", cubemeet, community: null } : { kind: "notFound" };
  }
  if (!row.is_private) {
    // It became public after the link was made. How one joins it is on its own page.
    const page = await fetchPublicCommunity(row.community_id);
    return page.kind === "ready" ? { ...page, cubemeet: null } : page;
  }
  return {
    kind: "ready",
    cubemeet: null,
    community: {
      name: row.name,
      description: row.description ?? "",
      membershipType: "private",
    },
  };
}
