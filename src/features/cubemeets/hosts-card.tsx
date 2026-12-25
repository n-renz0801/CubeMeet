import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { Card, rowDivider } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import { CommunityEmblem } from "@/features/communities/community-emblem";
import { colors } from "@/theme/colors";

import type { CubemeetRecord } from "./cubemeets-api";
import type { OrganizerPerson } from "./organizers-api";

function HostRow({
  leading,
  title,
  subtitle,
  isFirst,
  onPress,
}: {
  leading: ReactNode;
  title: string;
  subtitle: string;
  isFirst: boolean;
  // Undefined when there is nothing to open (a deleted account).
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={subtitle + ", " + title}
      disabled={!onPress}
      onPress={onPress}
      className={
        "min-h-[68px] flex-row items-center gap-3 px-4 py-3 active:bg-ink/5" + rowDivider(isFirst)
      }
    >
      {leading}
      <View className="flex-1">
        <Text numberOfLines={2} className="font-body-medium text-base text-ink">
          {title}
        </Text>
        <Text numberOfLines={1} className="font-body text-sm text-gray-600">
          {subtitle}
        </Text>
      </View>
      {onPress ? <Ionicons name="chevron-forward" size={20} color={colors.muted} /> : null}
    </Pressable>
  );
}

// Who is behind a Cubemeet: its community (when it has one), the creator, and one row for the other
// organizers.
export function HostsCard({
  cubemeet,
  organizers,
}: {
  cubemeet: CubemeetRecord;
  // Everyone who runs it, the creator included. Null when it could not be read.
  organizers: OrganizerPerson[] | null;
}) {
  const { community, creator } = cubemeet;
  const others = (organizers ?? []).filter((person) => person.id !== cubemeet.creatorId);

  return (
    <View>
      <SectionHeading icon="flag" title="Hosted by" />
      <Card>
        {community ? (
          <HostRow
            isFirst
            leading={<CommunityEmblem name={community.name} size={44} />}
            title={community.name}
            subtitle="Community"
            onPress={() =>
              router.push({ pathname: "/communities/[id]", params: { id: community.id } })
            }
          />
        ) : null}
        <HostRow
          isFirst={!community}
          leading={
            <Avatar
              name={creator?.name ?? "Someone"}
              path={creator?.avatarPath ?? null}
              size={44}
            />
          }
          title={creator?.name ?? "Someone"}
          subtitle="Creator"
          onPress={
            creator
              ? () => router.push({ pathname: "/users/[id]", params: { id: creator.id } })
              : undefined
          }
        />
        {others.length > 0 ? (
          <HostRow
            isFirst={false}
            leading={
              <View className="h-11 w-11 items-center justify-center rounded-[10px] bg-primary/10">
                <Ionicons name="people" size={22} color={colors.primary} />
              </View>
            }
            title={others.length + (others.length === 1 ? " organizer" : " organizers")}
            subtitle={others.map((person) => person.name).join(", ")}
            onPress={() =>
              router.push({ pathname: "/cubemeet-organizers", params: { id: cubemeet.id } })
            }
          />
        ) : null}
      </Card>
    </View>
  );
}
