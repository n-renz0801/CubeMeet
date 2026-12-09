import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Children, useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { avatarInitial } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { avatarUrl } from "@/features/auth/avatar-api";

import { loadPendingInvitations, withdrawCommunityInvitation } from "./community-invitations-api";
import {
  removeCommunityMember,
  respondToJoinRequest,
  type MembershipResult,
} from "./community-membership-api";
import {
  PEOPLE_FAILED_MESSAGE,
  loadCommunityPeople,
  type CommunityPeopleData,
  type PersonRow,
} from "./community-people-api";

// Same values as the `ink` and `primary` tokens in tailwind.config.js (Ionicons needs plain
// color strings) and Tailwind gray-200 for the loading skeleton.
const INK = "#151A24";
const PRIMARY = "#2457F5";
const GRAY_200 = "#E5E7EB";

type IconName = ComponentProps<typeof Ionicons>["name"];

type CommunityPeopleProps = {
  communityId: string;
  ownerId: string;
  // True when the signed-in person owns the community: they get the approve, decline and remove
  // controls. Everyone else sees names only.
  isOwner: boolean;
  // The member count shown in the Members pill (the same number as the header chip).
  memberCount: number;
  // Changes when the screen reloads (for example after coming back from the edit form).
  reloadKey: number;
  // Called after an owner action worked: the screen reloads, so the header's member count and
  // both groups show the new state.
  onChanged: () => void;
};

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; people: CommunityPeopleData; invited: PersonRow[] };

// The owner action that is running, and on whom. While one runs, every control is disabled.
type BusyAction = { userId: string; kind: "approve" | "decline" | "remove" | "withdraw" };

// A tap on a member opens that person's profile.
function openProfile(userId: string) {
  router.push({ pathname: "/users/[id]", params: { id: userId } });
}

// The Join requests group (only while requests are pending) and the Members group, under the
// first card of the community page.
export function CommunityPeople({
  communityId,
  ownerId,
  isOwner,
  memberCount,
  reloadKey,
  onChanged,
}: CommunityPeopleProps) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });
  // The member whose "..." was tapped (one row at a time).
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busy, setBusy] = useState<BusyAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Only the owner can read the invitations, so everyone else skips that query.
    const noInvitations = Promise.resolve({ ok: true as const, invited: [] as PersonRow[] });
    Promise.all([
      loadCommunityPeople(communityId),
      isOwner ? loadPendingInvitations(communityId) : noInvitations,
    ]).then(([result, invitations]) => {
      if (cancelled) return;
      setState((previous) => {
        if (result.ok && invitations.ok) {
          return { status: "ready", people: result.people, invited: invitations.invited };
        }
        // A failed quiet reload keeps the groups that are already on screen.
        return previous.status === "ready" ? previous : { status: "error" };
      });
      // A finished reload ends a running action: the row has moved or gone.
      setBusy(null);
      setExpandedId(null);
    });
    return () => {
      cancelled = true;
    };
  }, [communityId, isOwner, reloadKey, attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  // After a success the busy state stays on until the reload finishes (see the effect above).
  async function perform(action: BusyAction, run: () => Promise<MembershipResult>) {
    setActionError(null);
    setBusy(action);
    const result = await run();
    if (result.ok) {
      onChanged();
      return;
    }
    setBusy(null);
    setActionError(result.message);
  }

  if (state.status === "loading") return <PeopleSkeleton />;

  if (state.status === "error") {
    return (
      <View className="mt-8">
        <FormError message={PEOPLE_FAILED_MESSAGE} />
        <View className="mt-4">
          <Button label="Try again" variant="tonal" onPress={retry} />
        </View>
      </View>
    );
  }

  const { requests, members } = state.people;
  const invited = state.invited;
  // The owner first, then everyone else in the order they joined.
  const ordered = [
    ...members.filter((person) => person.userId === ownerId),
    ...members.filter((person) => person.userId !== ownerId),
  ];
  const anyBusy = busy !== null;

  return (
    <View>
      {actionError ? (
        <View className="mt-4">
          <FormError message={actionError} />
        </View>
      ) : null}

      {requests.length > 0 ? (
        <>
          <SectionTitle title="Join requests" count={requests.length} icon="person-add-outline" />
          <PeopleGroup>
            {requests.map((person) => {
              const rowKind = busy?.userId === person.userId ? busy.kind : null;
              return (
                <PersonItem
                  key={person.userId}
                  person={person}
                  interactive={isOwner}
                  trailing={
                    isOwner ? (
                      <View className="flex-row gap-2">
                        <RoundButton
                          label={`Approve request from ${person.displayName}`}
                          icon="checkmark"
                          tone="blue"
                          disabled={anyBusy}
                          loading={rowKind === "approve"}
                          onPress={() =>
                            void perform({ userId: person.userId, kind: "approve" }, () =>
                              respondToJoinRequest(communityId, person.userId, true),
                            )
                          }
                        />
                        <RoundButton
                          label={`Decline request from ${person.displayName}`}
                          icon="close"
                          tone="gray"
                          disabled={anyBusy}
                          loading={rowKind === "decline"}
                          onPress={() =>
                            void perform({ userId: person.userId, kind: "decline" }, () =>
                              respondToJoinRequest(communityId, person.userId, false),
                            )
                          }
                        />
                      </View>
                    ) : null
                  }
                />
              );
            })}
          </PeopleGroup>
        </>
      ) : null}

      {invited.length > 0 ? (
        <>
          <SectionTitle title="Invited" count={invited.length} icon="send-outline" />
          <PeopleGroup>
            {invited.map((person) => {
              const withdrawing = busy?.userId === person.userId && busy.kind === "withdraw";
              return (
                <PersonItem
                  key={person.userId}
                  person={person}
                  interactive
                  trailing={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Withdraw the invitation to ${person.displayName}`}
                      accessibilityState={{ disabled: anyBusy, busy: withdrawing }}
                      disabled={anyBusy}
                      onPress={() =>
                        void perform({ userId: person.userId, kind: "withdraw" }, () =>
                          withdrawCommunityInvitation(communityId, person.userId),
                        )
                      }
                      className={`min-h-[44px] min-w-[88px] items-center justify-center rounded-lg bg-primary/10 px-4 active:bg-primary/20 ${
                        anyBusy && !withdrawing ? "opacity-60" : ""
                      }`}
                    >
                      {withdrawing ? (
                        <ActivityIndicator size="small" color={PRIMARY} />
                      ) : (
                        <Text className="font-body-medium text-base text-primary">Withdraw</Text>
                      )}
                    </Pressable>
                  }
                />
              );
            })}
          </PeopleGroup>
        </>
      ) : null}

      <SectionTitle title="Members" count={memberCount} icon="people-outline" />
      <PeopleGroup>
        {ordered.map((person) => {
          const isOwnerRow = person.userId === ownerId;
          const expanded = expandedId === person.userId;
          const controls = isOwner && !isOwnerRow;
          const removing = busy?.userId === person.userId && busy.kind === "remove";

          let trailing: ReactNode = null;
          if (isOwnerRow) {
            trailing = <OwnerTag />;
          } else if (controls && expanded) {
            trailing = (
              <View className="flex-row items-center gap-1">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${person.displayName} from community`}
                  accessibilityState={{ disabled: anyBusy, busy: removing }}
                  disabled={anyBusy}
                  onPress={() =>
                    void perform({ userId: person.userId, kind: "remove" }, () =>
                      removeCommunityMember(communityId, person.userId),
                    )
                  }
                  className="h-11 justify-center rounded-lg bg-error/10 px-4 active:bg-error/20"
                >
                  <Text className="font-body-medium text-base text-error">
                    {removing ? "Removing\u2026" : "Remove"}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cancel"
                  accessibilityState={{ disabled: anyBusy }}
                  disabled={anyBusy}
                  onPress={() => setExpandedId(null)}
                  className="h-11 justify-center rounded-lg px-3 active:bg-ink/10"
                >
                  <Text className="font-body-medium text-base text-primary">Cancel</Text>
                </Pressable>
              </View>
            );
          } else if (controls) {
            trailing = (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`More options for ${person.displayName}`}
                accessibilityState={{ expanded: false, disabled: anyBusy }}
                disabled={anyBusy}
                onPress={() => {
                  setActionError(null);
                  setExpandedId(person.userId);
                }}
                className="h-11 w-11 items-center justify-center rounded-full active:bg-ink/10"
              >
                <Ionicons name="ellipsis-horizontal" size={22} color={INK} />
              </Pressable>
            );
          }

          return (
            <PersonItem
              key={person.userId}
              person={person}
              isOwnerRow={isOwnerRow}
              interactive={controls}
              expanded={expanded}
              trailing={trailing}
              onOpen={() => openProfile(person.userId)}
            />
          );
        })}
      </PeopleGroup>
    </View>
  );
}

// A section title (approved design p3e-01): ONE small blue icon, the title in 18 px extrabold and
// a gray count pill, 32 px above it. The icon and the pill are decoration; the title is the header.
function SectionTitle({ title, count, icon }: { title: string; count: number; icon: IconName }) {
  return (
    <View className="mb-3 mt-8 flex-row items-center">
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Ionicons name={icon} size={22} color={PRIMARY} />
      </View>
      <Text
        accessibilityRole="header"
        className="ml-2 font-heading-extrabold text-[18px] leading-6 text-ink"
      >
        {title}
      </Text>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="ml-2 min-w-[28px] items-center rounded-full bg-gray-200 px-2 py-0.5"
      >
        <Text
          className="font-body-semibold text-sm text-ink"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {count.toLocaleString("en-US")}
        </Text>
      </View>
    </View>
  );
}

// A white group with 16 px corners. The faint dividers start at the name (16 px padding, 44 px
// tile and 12 px gap give 72 px).
function PeopleGroup({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);

  return (
    <View className="overflow-hidden rounded-2xl bg-card">
      {items.map((item, index) => (
        <View key={index}>
          {index > 0 ? <View className="ml-[72px] h-px bg-ink/[0.08]" /> : null}
          {item}
        </View>
      ))}
    </View>
  );
}

type PersonItemProps = {
  person: PersonRow;
  isOwnerRow?: boolean;
  // True when the row holds buttons: then the parts are read separately. A names-only row is
  // read as one sentence.
  interactive: boolean;
  // While expanded, a long name is cut with an ellipsis to leave room for the buttons.
  expanded?: boolean;
  trailing?: ReactNode;
  // When set, the picture and the names are one button that opens the person's profile. The
  // trailing controls stay separate buttons.
  onOpen?: () => void;
};

function PersonItem({
  person,
  isOwnerRow = false,
  interactive,
  expanded = false,
  trailing,
  onOpen,
}: PersonItemProps) {
  const sentence = `${person.displayName}, @${person.username}${isOwnerRow ? ", owner" : ""}`;

  const identity = (
    <>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-primary"
      >
        {/* Fixed size on purpose: the initial must stay inside the tile at any font scale. */}
        <Text allowFontScaling={false} className="font-heading text-lg text-on-primary">
          {avatarInitial(person.displayName)}
        </Text>
        {person.avatarPath ? (
          <Image
            source={avatarUrl(person.avatarPath)}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : null}
      </View>
      <View className="ml-3 flex-1 pr-2">
        <Text
          numberOfLines={expanded ? 1 : undefined}
          ellipsizeMode="tail"
          className="font-body-medium text-base text-ink"
        >
          {person.displayName}
        </Text>
        <Text numberOfLines={1} className="font-body text-sm text-gray-600">
          {"@" + person.username}
        </Text>
      </View>
    </>
  );

  return (
    <View
      accessible={!interactive && !onOpen}
      accessibilityLabel={interactive || onOpen ? undefined : sentence}
      className="min-h-[68px] flex-row items-center px-4 py-3"
    >
      {onOpen ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={sentence}
          accessibilityHint="Opens profile"
          onPress={onOpen}
          className="min-h-[44px] flex-1 flex-row items-center active:opacity-70"
        >
          {identity}
        </Pressable>
      ) : (
        <View className="flex-1 flex-row items-center">{identity}</View>
      )}
      {trailing}
    </View>
  );
}

function OwnerTag() {
  return (
    <View className="rounded-full bg-primary/10 px-3 py-1">
      <Text className="font-body-medium text-sm text-primary">Owner</Text>
    </View>
  );
}

// A round 44 px tonal button with one icon. While its action runs it shows a spinner; while any
// other owner action runs it is dimmed and does nothing.
function RoundButton({
  label,
  icon,
  tone,
  disabled,
  loading,
  onPress,
}: {
  label: string;
  icon: "checkmark" | "close";
  tone: "blue" | "gray";
  disabled: boolean;
  loading: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy: loading }}
      disabled={disabled}
      onPress={onPress}
      className={`h-11 w-11 items-center justify-center rounded-full ${
        tone === "blue" ? "bg-primary/10 active:bg-primary/20" : "bg-ink/[0.08] active:bg-ink/15"
      } ${disabled && !loading ? "opacity-50" : ""}`}
    >
      {loading ? (
        <ActivityIndicator size="small" color={tone === "blue" ? PRIMARY : INK} />
      ) : (
        <Ionicons name={icon} size={22} color={tone === "blue" ? PRIMARY : INK} />
      )}
    </Pressable>
  );
}

// A static gray group in the shape of the real one (no pulse, like the detail card skeleton).
function PeopleSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading members" className="mt-8">
      <View className="h-6 w-32 rounded-lg" style={{ backgroundColor: GRAY_200 }} />
      <View className="mt-3 overflow-hidden rounded-2xl bg-card">
        {[0, 1, 2].map((index) => (
          <View key={index} className="min-h-[68px] flex-row items-center px-4 py-3">
            <View className="h-11 w-11 rounded-xl" style={{ backgroundColor: GRAY_200 }} />
            <View className="ml-3 flex-1">
              <View className="h-4 w-36 rounded-md" style={{ backgroundColor: GRAY_200 }} />
              <View className="mt-2 h-3 w-24 rounded-md" style={{ backgroundColor: GRAY_200 }} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
