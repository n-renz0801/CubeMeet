import { useLocalSearchParams } from "expo-router";

import { CubemeetScreen } from "@/features/cubemeets/cubemeet-screen";

type Params = { id?: string; created?: string; event?: string; round?: string };

const text = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);

// The page of one Cubemeet. Its id is in `?id=`; `?created=1` comes from the create flow. `?event=` and
// `?round=` open the rounds of one event. The key makes another Cubemeet or event a fresh screen.
export default function CubemeetRoute() {
  const { id, created, event, round } = useLocalSearchParams<Params>();
  const cubemeetId = text(id) ?? "";

  return (
    <CubemeetScreen
      key={[cubemeetId, text(event), text(round)].join(":")}
      cubemeetId={cubemeetId}
      justCreated={created === "1"}
      eventCode={text(event)}
      roundId={text(round)}
    />
  );
}
