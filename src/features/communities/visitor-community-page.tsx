import { router } from "expo-router";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { Page } from "@/components/ui/page";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stage } from "@/components/ui/stage";
import { Toolbar } from "@/components/ui/toolbar";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { PrivateLabel } from "@/features/cubemeets/kind";
import { MeetName, StageCube } from "@/features/cubemeets/live/live-header";
import type { PublicCommunity } from "@/features/sharing/share-api";

import { joinsAtOnce } from "./communities-api";

// A community without an account: its name and what it is about, never who is in it. The button asks to
// log in; logging in comes back here, and the route then shows the full page.
export function VisitorCommunityPage({
  community,
  outOfDate,
  onRefresh,
  onBack,
}: {
  community: PublicCommunity;
  outOfDate: boolean;
  onRefresh: () => Promise<void>;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const pull = usePullRefresh(onRefresh);
  const about = community.description.trim();

  return (
    <Page
      arrives="afterLoading"
      stage={
        <Stage
          toolbar={<Toolbar on="stage" onBack={onBack} />}
          art={<StageCube top={insets.top} />}
        >
          <View className="gap-3 px-5 pb-7 pt-[26px]">
            <MeetName name={community.name} />
            {community.membershipType === "private" ? <PrivateLabel /> : null}
          </View>
        </Stage>
      }
      footer={
        <Button
          label={joinsAtOnce(community.membershipType) ? "Join" : "Ask to join"}
          onPress={() => router.push("/login")}
        />
      }
      outOfDate={outOfDate}
      {...pull}
    >
      <View className="gap-7">
        {about !== "" ? (
          <View>
            <SectionHeading title="About" />
            <Text className="type-body-regular text-neutral">{about}</Text>
          </View>
        ) : null}
        <Text className="type-body-regular text-muted">
          Log in to see its Cubemeets, records and members.
        </Text>
      </View>
    </Page>
  );
}
