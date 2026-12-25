import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState, type ReactNode } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { PersonRow, type RowPerson } from "@/components/ui/person-row";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { Screen, goBackOr } from "@/components/ui/screen";
import { SearchField } from "@/components/ui/search-field";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { PeoplePicker } from "@/features/friends/people-picker";
import { colors } from "@/theme/colors";

import {
  loadPendingTransfer,
  startOwnershipTransfer,
  withdrawOwnershipTransfer,
  type PendingTransfer,
} from "./community-transfers-api";
import { RadioCard } from "./radio-card";
import { loadTransferPickerData, type TransferPickerData } from "./transfer-ownership-api";

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "not_found" }
  | { status: "ready"; data: TransferPickerData; pending: PendingTransfer | null };

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

// Choosing the new owner of a community, owner only. Any registered person can be chosen, a member
// or not. The dialog also asks whether the old owner stays as a member. After the request is sent
// the screen goes back. While a request waits for an answer, this screen shows it instead, with a way
// to withdraw it.
export function TransferOwnershipScreen({
  communityId,
  userId,
}: {
  communityId: string;
  userId: string;
}) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [query, setQuery] = useState("");
  const [leave, setLeave] = useState(false);
  const transfer = useConfirmAction<RowPerson>(
    (person) => startOwnershipTransfer(communityId, person.id, leave),
    goBack,
  );

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      loadTransferPickerData(communityId, userId),
      loadPendingTransfer(communityId),
    ]).then(([result, waiting]) => {
      if (cancelled) return;
      if (result.status !== "ok") setState({ status: result.status });
      else if (!waiting.ok) setState({ status: "error" });
      else setState({ status: "ready", data: result.data, pending: waiting.transfer });
    });
    return () => {
      cancelled = true;
    };
  }, [communityId, userId, attempt]);

  function goBack() {
    goBackOr({ pathname: "/communities/[id]", params: { id: communityId } });
  }

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  let body: ReactNode;
  if (state.status === "loading") {
    body = <RowSkeleton label="Loading people" />;
  } else if (state.status === "error") {
    body = <ErrorBlock onRetry={retry} />;
  } else if (state.status === "not_found") {
    body = (
      <StateBlock
        icon="alert-circle"
        title="Community not found"
        line="It may have been deleted."
      />
    );
  } else if (!state.data.isOwner) {
    body = (
      <StateBlock
        icon="lock-closed"
        title="Only the owner can transfer ownership"
        line="Ask the owner of this community."
      />
    );
  } else if (state.pending) {
    body = (
      <WaitingRequest communityId={communityId} transfer={state.pending} onWithdrawn={retry} />
    );
  } else {
    body = (
      <View className="gap-5">
        <View className="gap-3">
          <Text className="px-1 font-body text-base leading-6 text-muted">
            Choose the new owner. They must accept first.
          </Text>
          <SearchField value={query} onChangeText={setQuery} placeholder="Search people" />
        </View>
        <PeoplePicker
          query={query}
          friends={state.data.friends}
          excludeId={userId}
          emptyLine="Search by name to choose anyone."
          onChoose={(person) => {
            setLeave(false);
            transfer.ask(person);
          }}
          renderRight={() => <Ionicons name="chevron-forward" size={20} color={colors.muted} />}
        />
      </View>
    );
  }

  const first = firstNameOf(transfer.target?.name ?? "");
  const sending = transfer.dialog.phase === "working";

  return (
    <Screen
      title="Transfer ownership"
      onBack={goBack}
      headerContent={
        state.status === "ready" ? (
          <Text numberOfLines={2} className="font-body text-base text-muted">
            {"of " + state.data.communityName}
          </Text>
        ) : null
      }
    >
      {body}
      <ConfirmDialog
        {...transfer.dialog}
        tone="primary"
        title={"Make " + first + " the owner?"}
        message={"You stay the owner until " + first + " accepts."}
        confirmLabel="Send request"
      >
        <View accessibilityRole="radiogroup" className="gap-2">
          <RadioCard
            title="Stay as a member"
            description="You remain in the community."
            selected={!leave}
            disabled={sending}
            onPress={() => setLeave(false)}
          />
          <RadioCard
            title="Leave the community"
            description={"You\u2019re removed once " + first + " accepts."}
            selected={leave}
            disabled={sending}
            onPress={() => setLeave(true)}
          />
        </View>
      </ConfirmDialog>
    </Screen>
  );
}

// The request that waits for an answer. Withdraw acts at once: the owner can send it again.
function WaitingRequest({
  communityId,
  transfer,
  onWithdrawn,
}: {
  communityId: string;
  transfer: PendingTransfer;
  onWithdrawn: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { person } = transfer;

  async function withdraw() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await withdrawOwnershipTransfer(communityId);
    if (result.ok) {
      onWithdrawn();
      return;
    }
    setBusy(false);
    setError(result.message);
  }

  return (
    <View className="gap-3">
      <Text className="px-1 font-body text-base leading-6 text-muted">
        You stay the owner until they accept.
      </Text>
      <Card>
        <PersonRow
          person={{
            id: transfer.toUserId,
            // A deleted account.
            name: person?.displayName ?? "Someone",
            username: person?.username ?? "",
            avatarPath: person?.avatarPath ?? null,
          }}
          isFirst
          below={<Text className="font-body-medium text-sm text-muted">Waiting for an answer</Text>}
        />
      </Card>
      {error ? <FormError message={error} /> : null}
      <Button
        label="Withdraw request"
        variant="tonal"
        large
        loading={busy}
        onPress={() => void withdraw()}
      />
    </View>
  );
}
