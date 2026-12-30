import { useEffect, useState } from "react";
import { Platform, Pressable, Share, Text, useWindowDimensions, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Icon } from "@/components/ui/icon";
import { Note } from "@/components/ui/note";
import { Sheet } from "@/components/ui/sheet";
import { ErrorBlock } from "@/components/ui/state-block";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { useCopy } from "@/components/ui/use-copy";
import { colors } from "@/theme/colors";

import type { ShareTarget } from "./links";
import { fetchShareLink, renewShareLink, type ShareLink } from "./share-api";
import { ShareCard } from "./share-card";

// Not every browser can hand something to another app.
const canSend = () => Platform.OS !== "web" || typeof navigator.share === "function";

// The one way to share a Cubemeet or a community: a code to scan, the link to copy, or another app. Put
// it in a `Presence`.
export function ShareSheet({ target, onClose }: { target: ShareTarget; onClose: () => void }) {
  const [link, setLink] = useState<ShareLink | null>(null);
  const [failed, setFailed] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const { copied, copy } = useCopy();
  // Two buttons side by side leave no room for two words.
  const narrow = useWindowDimensions().width < 360;
  const { kind, id, name, when, isPrivate } = target;

  useEffect(() => {
    // A second try starts by clearing `failed`.
    if (failed) return;
    let active = true;
    void fetchShareLink({ kind, id, name, when, isPrivate }).then((next) => {
      if (!active) return;
      if (next === null) setFailed(true);
      else setLink(next);
    });
    return () => {
      active = false;
    };
  }, [kind, id, name, when, isPrivate, failed]);

  const renew = useConfirmAction<true>(async () => {
    const next = await renewShareLink(target);
    if (next === null) {
      return { ok: false, message: "Couldn\u2019t make a new link. Try again." };
    }
    setLink(next);
    return { ok: true };
  });

  async function onCopy(url: string) {
    setProblem((await copy(url)) ? null : "Couldn\u2019t copy the link.");
  }

  // Chat apps show little of the page behind the link, so the name and date go with it.
  async function onSend(url: string) {
    setProblem(null);
    try {
      await Share.share({ message: [name, when].filter(Boolean).join(", ") + "\n" + url });
    } catch (error) {
      // A browser also calls it a failure when the person changes their mind.
      if (error instanceof Error && error.name === "AbortError") return;
      setProblem("Couldn\u2019t share. Copy the link instead.");
    }
  }

  const closed = link?.isPrivate ?? isPrivate;

  return (
    <Sheet visible tall title="Share" onClose={onClose}>
      {failed ? (
        <ErrorBlock title={"Couldn\u2019t load the link"} onRetry={() => setFailed(false)} />
      ) : (
        <View className="gap-[18px]">
          <ShareCard name={name} when={when} url={link?.url ?? null} />
          <View className="flex-row items-center justify-center gap-2">
            <Icon name={closed ? "lock" : "globe"} size={20} color={colors.primary} />
            <Text className="type-label-control shrink text-neutral">
              {closed ? "Only people with this link" : "Anyone can open this"}
            </Text>
          </View>
          {problem !== null ? <Note kind="problem" text={problem} /> : null}
          <View className="flex-row gap-3">
            <Button
              label={copied ? "Copied" : narrow && canSend() ? "Copy" : "Copy link"}
              icon={copied ? "check" : "copy"}
              variant="secondary"
              large
              grow
              disabled={link === null}
              onPress={() => link && void onCopy(link.url)}
            />
            {canSend() ? (
              <Button
                label="Share"
                icon="share"
                large
                grow
                disabled={link === null}
                onPress={() => link && void onSend(link.url)}
              />
            ) : null}
          </View>
          {link?.isPrivate ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => renew.ask(true)}
              className="-mt-1 h-11 flex-row items-center gap-2 self-center rounded-full px-[18px] active:bg-bone"
            >
              <Icon name="reset" size={20} color={colors.primary} />
              <Text className="type-button-small text-primary">New link</Text>
            </Pressable>
          ) : null}
        </View>
      )}
      <ConfirmDialog
        {...renew.dialog}
        tone="primary"
        title="Make a new link?"
        message="The old link and QR code stop working. People who joined stay in."
        confirmLabel="New link"
        cancelLabel="Not now"
      />
    </Sheet>
  );
}
