import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

import { Icon, type IconName } from "@/components/ui/icon";
import { iconDrawings } from "@/components/ui/icon-drawings";

type OldIconName = ComponentProps<typeof Ionicons>["name"];

// Our icons by name, and for screens that are not rebuilt yet the old Ionicons names.
export type AnyIconName = IconName | OldIconName;

// Old names that have a drawing of our own.
const OURS: Partial<Record<OldIconName, IconName>> = {
  add: "plus",
  "alert-circle": "alert",
  calendar: "meets",
  "calendar-outline": "meets",
  "chatbubble-ellipses": "chat",
  "checkmark-done": "check",
  checkmark: "check",
  create: "pencil",
  "document-text": "doc",
  location: "pin",
  "lock-closed": "lock",
  "log-out": "logout",
  notifications: "bell",
  person: "profile",
  "person-add": "addperson",
  "person-add-outline": "addperson",
  "phone-portrait": "phone",
  stopwatch: "watch",
  "swap-horizontal": "swap",
  "time-outline": "watch",
};

function isOurs(name: AnyIconName): name is IconName {
  return name in iconDrawings;
}

// Lets a shared part serve old and rebuilt screens. Goes away with the last old screen: then the parts
// take an IconName and draw Icon.
export function AnyIcon({ name, size, color }: { name: AnyIconName; size: number; color: string }) {
  const ours = isOurs(name) ? name : OURS[name];
  if (ours) return <Icon name={ours} size={size} color={color} />;
  return <Ionicons name={name as OldIconName} size={size} color={color} />;
}
