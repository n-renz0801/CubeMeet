import { useState } from "react";
import { AccessibilityInfo, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Note } from "@/components/ui/note";
import { feel } from "@/lib/feel";

import { respondToCubemeetInvitation, type MyInvitation } from "./cubemeet-invitations-api";
import { RegisterAction } from "./register-action";
import type { CubemeetPage } from "./use-cubemeet-page";

// "Rina Dela Cruz invited you.", on the stage.
export function invitationLine({ invitation, events }: CubemeetPage): string | undefined {
  if (invitation === null) return undefined;
  const { eventCode, inviterName } = invitation;
  if (eventCode === null) return inviterName + " invited you.";
  const name = events?.find((event) => event.code === eventCode)?.name ?? "an event";
  return inviterName + " invited you to " + name + ".";
}

// The answer to an open invitation. To the Cubemeet: the events are asked first. To one event: you are in
// it straight away.
export function InvitationAction({
  page,
  invitation: { eventCode },
  onChanged,
}: {
  page: CubemeetPage;
  invitation: MyInvitation;
  // Reads the page again.
  onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState<"accept" | "decline" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function answer(accept: boolean) {
    if (busy !== null) return;
    setProblem(null);
    setBusy(accept ? "accept" : "decline");
    const result = await respondToCubemeetInvitation(page.cubemeet.id, accept, eventCode);
    if (result.ok) {
      feel.done();
      AccessibilityInfo.announceForAccessibility(accept ? "You\u2019re in" : "Invitation declined");
    } else setProblem(result.message);
    if (result.ok || result.stale) await onChanged();
    setBusy(null);
  }

  return (
    <View className="gap-2.5">
      {problem ? <Note kind="problem" text={problem} /> : null}
      {eventCode === null ? (
        <RegisterAction page={page} onChanged={onChanged} />
      ) : (
        <Button
          label="Count me in"
          loading={busy === "accept"}
          disabled={busy === "decline"}
          onPress={() => void answer(true)}
        />
      )}
      <Button
        label="Decline"
        variant="secondary"
        large
        loading={busy === "decline"}
        disabled={busy === "accept"}
        onPress={() => void answer(false)}
      />
    </View>
  );
}
