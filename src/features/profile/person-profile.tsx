import { router } from "expo-router";
import { useCallback, useEffect } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { goBackOr } from "@/components/ui/go-back";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { RoundButton } from "@/components/ui/round-button";
import { ErrorBlock, NotAvailable, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { firstNames } from "@/features/cubemeets/live/names";
import { usePageLoad, type PageLoad } from "@/features/cubemeets/page-load";
import {
  fetchPerson,
  runFriendAction,
  type FriendAction,
  type PersonData,
} from "@/features/friends/people-api";
import { useFriendAction } from "@/features/friends/use-friend-action";

import { FriendsPill } from "./friends-pill";
import { lowStage, ProfileStage } from "./profile-stage";
import { useProfileParts } from "./use-profile-parts";

const back = () => goBackOr("/");

async function fetchThem(myId: string, personId: string): Promise<PageLoad<PersonData>> {
  const person = await fetchPerson(myId, personId);
  if (person.kind === "not_found") return { kind: "notFound" };
  return person.kind === "ok" ? { kind: "ready", ...person.data } : { kind: "error" };
}

// Without an account.
export function PersonVisitor() {
  return (
    <Page toolbar={<Toolbar onBack={back} />}>
      <StateBlock
        art="first"
        title="Log in to see profiles"
        line="Their times and friends are there."
        action={{ label: "Log in", onPress: () => router.push("/login") }}
      />
    </Page>
  );
}

// What you can do about someone, at the bottom of their profile.
function FriendFooter({
  first,
  relationship,
  busy,
  problem,
  onAction,
}: {
  first: string;
  relationship: PersonData["relationship"];
  busy: FriendAction | null;
  problem: string | null;
  // "unfriend" asks first.
  onAction: (action: FriendAction) => void;
}) {
  return (
    <View className="gap-2.5">
      {problem !== null ? <Note kind="problem" text={problem} /> : null}
      {relationship === "none" ? (
        <Button
          icon="addperson"
          label="Add friend"
          large
          loading={busy !== null}
          onPress={() => onAction("send")}
        />
      ) : relationship === "request_sent" ? (
        <Button
          label="Take back request"
          variant="secondary"
          large
          loading={busy !== null}
          onPress={() => onAction("cancel")}
        />
      ) : relationship === "friends" ? (
        <Button
          icon="check"
          label="Friends"
          accessibilityLabel={"Friends. Unfriend " + first}
          variant="secondary"
          large
          loading={busy !== null}
          onPress={() => onAction("unfriend")}
        />
      ) : (
        <>
          <Text className="type-body-name text-center text-ink">
            {first + " wants to be friends"}
          </Text>
          <View className="flex-row gap-2.5">
            <Button
              label="Decline"
              variant="secondary"
              large
              grow
              loading={busy === "decline"}
              disabled={busy !== null && busy !== "decline"}
              onPress={() => onAction("decline")}
            />
            <Button
              label="Accept"
              large
              grow
              loading={busy === "accept"}
              disabled={busy !== null && busy !== "accept"}
              onPress={() => onAction("accept")}
            />
          </View>
        </>
      )}
    </View>
  );
}

// The profile of someone else.
export function PersonProfile({ personId, myId }: { personId: string; myId: string }) {
  const insets = useSafeAreaInsets();
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => fetchThem(myId, personId), [myId, personId]),
  );
  const parts = useProfileParts(personId, false);
  const { refresh: refreshTimes } = parts;
  const refreshAll = useCallback(
    () => Promise.all([refresh(), refreshTimes()]),
    [refresh, refreshTimes],
  );
  useRefreshOnReturn(refreshAll);
  const pull = usePullRefresh(refreshAll);
  const { busy, problem, run } = useFriendAction(refresh);
  const unfriend = useConfirmAction<string>(
    (id) => runFriendAction("unfriend", id),
    () => void refresh(),
  );

  // Your own profile is a tab.
  const isSelf = personId === myId;
  useEffect(() => {
    if (isSelf) router.replace("/profile");
  }, [isSelf]);
  if (isSelf) return null;

  if (state.kind === "notFound") {
    return (
      <Page toolbar={<Toolbar onBack={back} />}>
        <NotAvailable onBack={() => router.dismissTo("/")} backLabel="Back to Home" />
      </Page>
    );
  }

  const ready = state.kind === "ready" ? state : null;
  const failed = state.kind === "error";
  const name = ready?.profile.displayName ?? "";
  const first = firstNames([name], [name])[0];

  return (
    <Page
      outOfDate={outOfDate || parts.outOfDate}
      {...pull}
      shrinking={{
        low: lowStage(insets),
        part: parts.part,
        stage: (shrink) => (
          <ProfileStage
            person={ready?.profile ?? null}
            left={<RoundButton icon="back" kind="glass" label="Back" onPress={back} />}
            leftStays
            right={
              ready ? (
                <FriendsPill
                  friends={ready.friends}
                  count={ready.friendCount}
                  owner={first}
                  onPress={() =>
                    router.push({ pathname: "/their-friends", params: { id: personId } })
                  }
                />
              ) : null
            }
            part={parts.part}
            onPart={parts.setPart}
            shrink={shrink}
          />
        ),
      }}
      footer={
        ready ? (
          <FriendFooter
            first={first}
            relationship={ready.relationship}
            busy={busy?.action ?? null}
            problem={problem}
            onAction={(action) =>
              action === "unfriend" ? unfriend.ask(personId) : void run(action, personId)
            }
          />
        ) : undefined
      }
      list={failed ? undefined : parts.list}
    >
      {failed ? (
        <ErrorBlock title={"Couldn\u2019t load this profile"} onRetry={retry} />
      ) : (
        parts.content
      )}
      <ConfirmDialog
        {...unfriend.dialog}
        title={"Unfriend " + first + "?"}
        message="You can send a new request later."
        confirmLabel="Unfriend"
      />
    </Page>
  );
}
