import { router } from "expo-router";
import { View } from "react-native";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ListRow } from "@/components/ui/list-row";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { goBackOr } from "@/components/ui/screen";
import { ErrorBlock, NotAvailable } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";

import { deleteCommunity } from "./community-delete-api";
import { useCommunityPage } from "./use-community-page";

// What the owner can change. A plain list until 7.14 replaces it in step R9c.
export function CommunityManageScreen({
  communityId,
  userId,
}: {
  communityId: string;
  userId: string;
}) {
  const { state, retry } = useCommunityPage(communityId, userId);
  const params = { id: communityId };
  const back = () => goBackOr({ pathname: "/communities/[id]", params });
  const remove = useConfirmAction<true>(
    () => deleteCommunity(communityId),
    () => router.dismissTo("/communities"),
  );
  const owns = state.kind === "ready" && state.detail.relation === "owner";

  return (
    <Page toolbar={<Toolbar title="Manage" onBack={back} />}>
      {state.kind === "loading" ? <LoadingRows label="Loading this community" rows={3} /> : null}
      {state.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load this community"} onRetry={retry} />
      ) : null}
      {owns ? (
        <View>
          <ListRow
            icon="pencil"
            title="Edit"
            onPress={() => router.push({ pathname: "/communities/edit/[id]", params })}
          />
          <ListRow
            icon="swap"
            title="Hand over"
            onPress={() => router.push({ pathname: "/transfer-ownership", params })}
          />
          <ListRow
            icon="trash"
            title="Delete community"
            tone="danger"
            arrow={false}
            onPress={() => remove.ask(true)}
            last
          />
        </View>
      ) : null}
      {state.kind === "notFound" || (state.kind === "ready" && !owns) ? (
        <NotAvailable
          onBack={() => router.dismissTo("/communities")}
          backLabel="Back to Communities"
        />
      ) : null}
      <ConfirmDialog
        {...remove.dialog}
        title={"Delete " + (state.kind === "ready" ? state.detail.name : "this community") + "?"}
        message={
          "All its members and all its Cubemeets with their results are deleted too. It can\u2019t be undone."
        }
        confirmLabel="Delete"
      />
    </Page>
  );
}
