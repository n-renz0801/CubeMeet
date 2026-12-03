import { NativeTabs } from "expo-router/unstable-native-tabs";

// Same values as the `ink`, `primary` and `card` tokens in tailwind.config.js.
// NativeTabs needs plain color strings, not classes.
const INK = "#151A24";
const PRIMARY = "#2457F5";
const PRIMARY_TINT = "rgba(36, 87, 245, 0.12)";
const CARD = "#FFFFFF";

export default function TabsLayout() {
  return (
    <NativeTabs
      backgroundColor={CARD}
      iconColor={{ default: INK, selected: PRIMARY }}
      indicatorColor={PRIMARY_TINT}
      labelStyle={{
        default: { color: INK, fontFamily: "InstrumentSans_600SemiBold" },
        selected: { color: PRIMARY, fontFamily: "InstrumentSans_600SemiBold" },
      }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="cubemeets">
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
