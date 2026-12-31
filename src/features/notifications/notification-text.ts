import type { IconName } from "@/components/ui/icon";

import type { NotificationItem } from "./notifications-api";

// What a row shows at its left: the person who did it, the community, the event, or an icon.
type Mark = "person" | "community" | "event" | IconName;

export type NotificationText = { mark: Mark; title: string; detail: string | null };

// The two short lines of a notification: who or what, then what happened.
export function textOf(item: NotificationItem): NotificationText {
  const who = item.actor?.displayName ?? "Someone";
  const community = item.communityName ?? "A community";
  const cubemeet = item.cubemeetName ?? "A Cubemeet";
  const event = item.eventName ?? "An event";
  const status = item.action?.status ?? null;
  // How something ended that waited for an answer.
  const said = (yes: string) =>
    status === "accepted" ? yes : status === "declined" ? "You said no" : "Not open any more";

  switch (item.type) {
    case "friend_request_received":
      return {
        mark: "person",
        title: who,
        detail:
          status === null || status === "pending" ? "Wants to be friends" : said("Now your friend"),
      };
    case "friend_request_accepted":
      return { mark: "person", title: who, detail: "Now your friend" };
    case "community_invitation_received":
      return {
        mark: "community",
        title: community,
        detail: status === null || status === "pending" ? who + " invited you" : said("You are in"),
      };
    case "cubemeet_invitation_received":
      return {
        mark: item.eventCode ? "event" : "meets",
        title: item.eventCode ? event + ", " + cubemeet : cubemeet,
        detail: status === null || status === "pending" ? who + " invited you" : said("You are in"),
      };
    case "community_transfer_received":
    case "ownership_offer_received": {
      const thing = item.type === "community_transfer_received" ? community : cubemeet;
      if (status === null || status === "pending") {
        return { mark: "swap", title: "Take over " + thing, detail: "From " + who };
      }
      return { mark: "swap", title: thing, detail: said("Yours now") };
    }
    case "ownership_offer_accepted":
      return { mark: "person", title: who, detail: "Took over " + cubemeet };
    case "ownership_offer_declined":
      return { mark: "person", title: who, detail: "Said no to " + cubemeet };
    case "organizer_appointed":
      return { mark: "meets", title: cubemeet, detail: "You are an organizer" };
    case "registration_confirmed":
      return { mark: "meets", title: cubemeet, detail: "You are in" };
    case "registration_deadline_changed":
      return { mark: "watch", title: "New deadline to join", detail: cubemeet };
    case "removed_from_cubemeet":
      return { mark: "meets", title: cubemeet, detail: "You were taken off the list" };
    case "participant_withdrew":
      return { mark: "person", title: who, detail: "Left " + cubemeet };
    case "event_withdrew":
      return { mark: "person", title: who, detail: "Dropped " + event + ", " + cubemeet };
    case "event_removed":
      return { mark: "event", title: event + " was removed", detail: cubemeet };
    case "removed_from_event":
      return { mark: "event", title: "You were taken off " + event, detail: cubemeet };
    case "event_ended":
      return { mark: "event", title: event + " has ended", detail: cubemeet };
    case "event_reopened":
      return { mark: "event", title: event + " is open again", detail: cubemeet };
    case "advanced_to_round":
      return {
        mark: "event",
        title: "You are in Round " + item.roundNumber,
        detail: event + ", " + cubemeet,
      };
    case "cubemeet_started":
      return { mark: "meets", title: cubemeet, detail: "Has started" };
    case "cubemeet_created":
      return { mark: "person", title: who + " made a Cubemeet", detail: cubemeet };
    default:
      return { mark: "bell", title: "News", detail: null };
  }
}
