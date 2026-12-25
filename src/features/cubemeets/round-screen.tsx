import { View } from "react-native";

import { Screen, goBackOr } from "@/components/ui/screen";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";

import { useRoundPanel } from "./use-round-panel";

// One round and its live results (route `/cubemeet-round?id=&round=`).
export function RoundScreen({ cubemeetId, roundId }: { cubemeetId: string; roundId: string }) {
  function goBack() {
    goBackOr({ pathname: "/cubemeet-events", params: { id: cubemeetId } });
  }

  const panel = useRoundPanel({ cubemeetId, roundId, onRemoved: goBack });
  const pull = usePullRefresh(panel.load);
  const { round } = panel;

  return (
    <Screen
      title={round === null ? "Round" : panel.data?.eventName + " round " + round.number}
      onBack={goBack}
      headerContent={panel.summary ? <View className="mt-1">{panel.summary}</View> : null}
      footer={panel.footer}
      outOfDate={panel.outOfDate}
      list={panel.list}
      {...pull}
    >
      {panel.body}
      {panel.overlays}
    </Screen>
  );
}
