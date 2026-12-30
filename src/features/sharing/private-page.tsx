import { router } from "expo-router";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/ui/avatar";
import { ListRow } from "@/components/ui/list-row";
import { Page } from "@/components/ui/page";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stage } from "@/components/ui/stage";
import { Toolbar } from "@/components/ui/toolbar";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { PrivateLabel } from "@/features/cubemeets/kind";
import { LiveTitle, MeetName, MeetTitle, StageCube } from "@/features/cubemeets/live/live-header";

import type { PrivatePageInfo } from "./private-api";

// A private Cubemeet or community, for someone signed in without its link: what it is called, when it is
// and who can give them the link.
export function PrivatePage({
  name,
  cubemeet,
  person,
  onBack,
  onRefresh,
}: PrivatePageInfo & { onBack: () => void; onRefresh: () => Promise<void> }) {
  const insets = useSafeAreaInsets();
  const pull = usePullRefresh(onRefresh);

  return (
    <Page
      arrives="afterLoading"
      stage={
        <Stage
          toolbar={<Toolbar on="stage" onBack={onBack} />}
          art={<StageCube top={insets.top} locked />}
        >
          {cubemeet === null ? (
            <View className="gap-3 px-5 pb-7 pt-[26px]">
              <MeetName name={name} />
              <PrivateLabel />
            </View>
          ) : cubemeet.status === "ongoing" ? (
            <View className="pb-7">
              <LiveTitle name={name} isPrivate {...cubemeet} />
            </View>
          ) : (
            <MeetTitle name={name} cubemeet={{ ...cubemeet, isPrivate: true }} />
          )}
        </Stage>
      }
      {...pull}
    >
      <View className="gap-7">
        <View>
          <Text accessibilityRole="header" className="type-heading-section text-ink">
            {cubemeet === null ? "This community is private" : "This Cubemeet is private"}
          </Text>
          <Text className="type-body-regular mt-1 text-muted">
            {cubemeet === null ? "Ask the owner for the link." : "Ask the organizer for the link."}
          </Text>
        </View>
        <View>
          <SectionHeading title={cubemeet === null ? "Owner" : "Organizer"} />
          <ListRow
            picture={<Avatar name={person.name} path={person.avatarPath} size={44} />}
            title={person.name}
            detail={person.username ? "@" + person.username : undefined}
            onPress={() => router.push({ pathname: "/users/[id]", params: { id: person.id } })}
            last
          />
        </View>
      </View>
    </Page>
  );
}
