import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Card, rowDivider } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { goBackOr, Screen } from "@/components/ui/screen";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useSession } from "@/features/auth/auth-provider";
import { colors } from "@/theme/colors";

import { deleteCubemeetDraft } from "./cubemeets-api";
import { draftTitle, useMyDrafts, type Draft } from "./use-my-drafts";

// Every Cubemeet the person has started and not made live, newest saved first. Tap one to go on
// with it; the trash button deletes it after one confirmation.
export function YourDraftsScreen() {
  const { session, isLoading } = useSession();
  const { state, outOfDate, refresh, retry, removeLocal } = useMyDrafts(session !== null);
  const pull = usePullRefresh(refresh);
  const remove = useConfirmAction<Draft>(
    (draft) => deleteCubemeetDraft(draft.id),
    (draft) => removeLocal(draft.id),
  );

  let body;
  if (isLoading || state.kind === "loading") {
    body = <RowSkeleton label="Loading your drafts" />;
  } else if (state.kind === "error") {
    body = <ErrorBlock title={"Couldn\u2019t load your drafts"} onRetry={retry} />;
  } else if (state.items.length === 0) {
    body = (
      <StateBlock
        icon="document-text"
        title="No drafts"
        line="Cubemeets you start but do not finish show up here."
      >
        <View className="mt-4 min-w-[180px]">
          <Button label="Create Cubemeet" onPress={() => router.push("/create-cubemeet")} />
        </View>
      </StateBlock>
    );
  } else {
    body = (
      <Card>
        {state.items.map((draft, index) => (
          <View key={draft.id} className={"flex-row items-center pr-2" + rowDivider(index === 0)}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                "Resume " + draftTitle(draft) + ". Last saved " + draft.savedLabel
              }
              onPress={() =>
                router.push({ pathname: "/create-cubemeet", params: { id: draft.id } })
              }
              className="min-h-[68px] flex-1 justify-center py-3 pl-4 pr-2 active:bg-ink/5"
            >
              <Text numberOfLines={2} className="font-body-medium text-base text-ink">
                {draftTitle(draft)}
              </Text>
              <Text className="font-body text-sm text-muted">
                {"Last saved " + draft.savedLabel}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={"Delete " + draftTitle(draft)}
              onPress={() => remove.ask(draft)}
              className="h-11 w-11 items-center justify-center rounded-full active:bg-error/10"
            >
              <Ionicons name="trash" size={20} color={colors.error} />
            </Pressable>
          </View>
        ))}
      </Card>
    );
  }

  return (
    <Screen title="Your drafts" onBack={() => goBackOr("/")} outOfDate={outOfDate} {...pull}>
      {body}
      <ConfirmDialog
        {...remove.dialog}
        title="Delete this draft?"
        message={"This draft will be deleted for good. You can\u2019t undo this."}
        confirmLabel="Delete draft"
      >
        {remove.target ? (
          <View className="items-center">
            <Text numberOfLines={2} className="text-center font-heading text-lg text-ink">
              {draftTitle(remove.target)}
            </Text>
            <Text className="font-body text-sm text-muted">
              {"Last saved " + remove.target.savedLabel}
            </Text>
          </View>
        ) : null}
      </ConfirmDialog>
    </Screen>
  );
}
