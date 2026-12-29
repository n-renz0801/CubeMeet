import { router } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";

import { Screen, goBackOr } from "@/components/ui/screen";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";

import { useRoundPanel } from "./use-round-panel";

// One round before the Cubemeet starts, or its results after it finished (route
// `/cubemeet-round?id=&round=`). A live Cubemeet has its rounds on its own page, so this one goes there.
export function RoundScreen({ cubemeetId, roundId }: { cubemeetId: string; roundId: string }) {
  function goBack() {
    goBackOr({ pathname: "/cubemeet-events", params: { id: cubemeetId } });
  }

  const panel = useRoundPanel({ cubemeetId, roundId, onRemoved: goBack });
  const pull = usePullRefresh(panel.load);
  const { round } = panel;

  const live = panel.frame?.status === "ongoing";
  useEffect(() => {
    if (live) router.replace({ pathname: "/cubemeet", params: { id: cubemeetId } });
  }, [live, cubemeetId]);

  return (
    <Screen
      title={round === null ? "Round" : panel.data?.eventName + " round " + round.number}
      onBack={goBack}
      headerContent={panel.summary ? <View className="mt-1">{panel.summary}</View> : null}
      outOfDate={panel.outOfDate}
      list={panel.list}
      {...pull}
    >
      {panel.body}
      {panel.overlays}
    </Screen>
  );
}
