import { router } from "expo-router";
import { View } from "react-native";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { goBackOr } from "@/components/ui/go-back";
import { ListRow } from "@/components/ui/list-row";
import { Page } from "@/components/ui/page";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useSession } from "@/features/auth/auth-provider";

import { deleteCubemeetDraft } from "./cubemeets-api";
import { draftTitle, useMyDrafts, type Draft } from "./use-my-drafts";

// What the person started and did not publish yet, last changed first. A tap goes on where they
// stopped; the bin asks first.
export function YourDraftsScreen() {
  const { session, isLoading } = useSession();
  const { state, outOfDate, refresh, retry, removeLocal } = useMyDrafts(session !== null);
  const pull = usePullRefresh(refresh);
  const remove = useConfirmAction<Draft>(
    (draft) => deleteCubemeetDraft(draft.id),
    (draft) => removeLocal(draft.id),
  );
  const loading = isLoading || state.kind === "loading";

  return (
    <Page
      toolbar={<Toolbar title="Drafts" onBack={() => goBackOr("/cubemeets")} />}
      outOfDate={outOfDate}
      {...pull}
    >
      {loading ? <LoadingRows label="Loading your drafts" rows={2} /> : null}
      {!loading && state.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load your drafts"} onRetry={retry} />
      ) : null}
      {!loading && state.kind === "ready" ? (
        state.items.length === 0 ? (
          <StateBlock
            art="first"
            title="No drafts"
            line="Cubemeets you have not published yet show up here."
          />
        ) : (
          <View>
            {state.items.map((draft, index) => (
              <ListRow
                key={draft.id}
                icon="doc"
                title={draftTitle(draft)}
                detail={draft.savedLabel}
                onPress={() =>
                  router.push({ pathname: "/create-cubemeet", params: { id: draft.id } })
                }
                right={
                  <RoundButton
                    icon="trash"
                    size={44}
                    label={"Delete " + draftTitle(draft)}
                    onPress={() => remove.ask(draft)}
                  />
                }
                last={index === state.items.length - 1}
              />
            ))}
          </View>
        )
      ) : null}
      <ConfirmDialog
        {...remove.dialog}
        title={remove.target ? "Delete " + draftTitle(remove.target) + "?" : "Delete this draft?"}
        message={"You can\u2019t undo this."}
        confirmLabel="Delete"
      />
    </Page>
  );
}
