import { NativeTabs } from "expo-router/unstable-native-tabs";
import { colors } from "@/theme/colors";

export default function TabsLayout() {
  return (
    <NativeTabs
      backgroundColor={colors.onPrimary}
      iconColor={{ default: colors.ink, selected: colors.primary }}
      indicatorColor={colors.tint}
      labelStyle={{
        default: { color: colors.ink, fontFamily: "InstrumentSans_600SemiBold" },
        selected: { color: colors.primary, fontFamily: "InstrumentSans_600SemiBold" },
      }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Cubemeets</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "trophy", selected: "trophy.fill" }}
          md="emoji_events"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="communities">
        <NativeTabs.Trigger.Label>Communities</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "person.3", selected: "person.3.fill" }}
          md="groups"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "person", selected: "person.fill" }} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
