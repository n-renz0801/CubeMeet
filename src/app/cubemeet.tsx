import { useLocalSearchParams } from "expo-router";

import { useSession } from "@/features/auth/auth-provider";
import { CubemeetScreen, MeetLoading } from "@/features/cubemeets/cubemeet-screen";
import { VisitorMeetScreen } from "@/features/cubemeets/visitor-meet-screen";

type Params = { id?: string; created?: string; event?: string; round?: string; open?: string };

const text = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);

// The page of one Cubemeet. Its id is in `?id=`; `?created=1` comes from the create flow. `?event=` and
// `?round=` open the rounds of one event; with them `?open=me` opens your own times and `?open=advance`
// the list of who goes on. The key makes another Cubemeet, event or
// account a fresh screen. Without an account it is a page of its own, without people.
export default function CubemeetRoute() {
  const { id, created, event, round, open } = useLocalSearchParams<Params>();
  const { session, isLoading } = useSession();
  const cubemeetId = text(id) ?? "";

  if (isLoading) return <MeetLoading />;
  if (session === null) {
    return <VisitorMeetScreen key={cubemeetId} cubemeetId={cubemeetId} />;
  }

  return (
    <CubemeetScreen
      key={[session.user.id, cubemeetId, text(event), text(round), text(open)].join(":")}
      cubemeetId={cubemeetId}
      justCreated={created === "1"}
      eventCode={text(event)}
      roundId={text(round)}
      opens={open === "me" || open === "advance" ? open : null}
    />
  );
}
