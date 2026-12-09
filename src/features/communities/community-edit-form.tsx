import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { TextField } from "@/components/ui/text-field";

import type { MembershipType } from "./communities-api";
import type { CommunityDetail } from "./community-detail-api";
import { DeleteCommunity } from "./community-delete";
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  normalizeName,
  updateCommunity,
  validateName,
} from "./community-form-api";
import {
  loadPendingTransfer,
  withdrawOwnershipTransfer,
  type LoadPendingTransferResult,
  type PendingTransfer,
} from "./community-transfers-api";
import { RadioCard } from "./radio-card";

// Same values as the `primary`, `ink` tokens in tailwind.config.js and Tailwind gray-500
// (icons and placeholders need plain color strings).
const PRIMARY = "#2457F5";
const INK = "#151A24";
const PLACEHOLDER = "#6B7280";

const PENDING_FAILED_MESSAGE =
  "Couldn\u2019t check for a waiting request. Check your connection and try again.";

// After a saved edit: back to the community page (which reloads when it comes into focus).
function leaveEdit(communityId: string) {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace({ pathname: "/communities/[id]", params: { id: communityId } });
  }
}

// What the Ownership group knows about an open ownership request.
type PendingState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; transfer: PendingTransfer | null };

// A reload that fails keeps what is already on screen (a first load that fails shows the error).
function nextPending(previous: PendingState, result: LoadPendingTransferResult): PendingState {
  if (result.ok) return { status: "ready", transfer: result.transfer };
  return previous.status === "ready" ? previous : { status: "error" };
}

// The grouped form of picture p3e-04: Details, Who can join, Save changes, Ownership, and the
// Delete community button set apart at the bottom. While an ownership request is open, the
// Ownership row is replaced by the person's row with "Waiting for an answer" and Withdraw.
export function EditCommunityForm({ community }: { community: CommunityDetail }) {
  const [name, setName] = useState(community.name);
  const [description, setDescription] = useState(community.description ?? "");
  const [type, setType] = useState<MembershipType>(community.membershipType);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [pending, setPending] = useState<PendingState>({ status: "loading" });
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);

  // Reads the open request every time this screen comes into focus (also when the person returns
  // from the picker after sending one). A failed reload keeps what is already on screen. The
  // form fields above are not touched: only this group changes.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadPendingTransfer(community.id).then((result) => {
        if (cancelled) return;
        setPending((previous) => nextPending(previous, result));
      });
      return () => {
        cancelled = true;
      };
    }, [community.id]),
  );

  function retryPending() {
    setPending({ status: "loading" });
    loadPendingTransfer(community.id).then((result) => {
      setPending((previous) => nextPending(previous, result));
    });
  }

  async function withdraw() {
    if (withdrawing) return;
    setWithdrawError(null);
    setWithdrawing(true);
    const result = await withdrawOwnershipTransfer(community.id);
    setWithdrawing(false);
    if (result.ok) {
      setPending({ status: "ready", transfer: null });
    } else {
      setWithdrawError(result.message);
    }
  }

  async function save() {
    if (saving) return;
    setSaveError(null);
    const nameMessage = validateName(name);
    setNameError(nameMessage);
    if (nameMessage) return;

    const nextName = normalizeName(name);
    const nextDescription = description.trim();

    // Nothing changed: leave without a network call.
    if (
      nextName === community.name &&
      nextDescription === (community.description ?? "") &&
      type === community.membershipType
    ) {
      leaveEdit(community.id);
      return;
    }

    setSaving(true);
    const result = await updateCommunity(community.id, nextName, nextDescription, type);
    if (!result.ok) {
      if (result.field === "name") {
        setNameError(result.message);
      } else {
        setSaveError(result.message);
      }
      setSaving(false);
      return;
    }
    leaveEdit(community.id);
  }

  let ownership: ReactNode;
  if (pending.status === "loading") {
    ownership = (
      <View className="min-h-[64px] items-center justify-center">
        <ActivityIndicator accessibilityLabel="Loading" color={PRIMARY} />
      </View>
    );
  } else if (pending.status === "error") {
    ownership = (
      <View className="p-4">
        <FormError message={PENDING_FAILED_MESSAGE} />
        <View className="mt-3">
          <Button label="Try again" variant="tonal" onPress={retryPending} />
        </View>
      </View>
    );
  } else if (pending.transfer) {
    ownership = (
      <PendingRow transfer={pending.transfer} withdrawing={withdrawing} onWithdraw={withdraw} />
    );
  } else {
    ownership = (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Transfer ownership. The new owner has to accept."
        onPress={() =>
          router.push({ pathname: "/transfer-ownership", params: { id: community.id } })
        }
        className="min-h-[64px] flex-row items-center px-4 py-3 active:bg-ink/5"
      >
        <View className="flex-1">
          <Text className="font-body-medium text-base text-ink">Transfer ownership</Text>
          <Text className="mt-0.5 font-body text-[15px] leading-5 text-gray-600">
            The new owner has to accept.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color={INK} />
      </Pressable>
    );
  }

  return (
    <View>
      <GroupTitle
        first
        title="Details"
        icon={<Ionicons name="id-card-outline" size={22} color={PRIMARY} />}
      />
      <View className="rounded-2xl bg-card p-4">
        <TextField
          label="Name"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setNameError(null);
          }}
          maxLength={NAME_MAX}
          counter={`${name.length}/${NAME_MAX}`}
          error={nameError}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="next"
        />
        <View className="mt-4">
          <TextField
            label="Description"
            value={description}
            onChangeText={setDescription}
            maxLength={DESCRIPTION_MAX}
            counter={`${description.length}/${DESCRIPTION_MAX}`}
            placeholder="Say what the community is about"
            placeholderTextColor={PLACEHOLDER}
            multiline
            autoCapitalize="sentences"
          />
        </View>
      </View>

      <GroupTitle
        title="Who can join"
        icon={<Ionicons name="lock-open-outline" size={22} color={PRIMARY} />}
      />
      <View accessibilityRole="radiogroup" className="gap-2 rounded-2xl bg-card p-4">
        <RadioCard
          title="Open"
          description="Anyone can join."
          selected={type === "open"}
          onPress={() => setType("open")}
        />
        <Text className="px-1 font-body text-sm leading-5 text-gray-600">
          Switching to Open accepts all pending requests at once.
        </Text>
        <RadioCard
          title="Approval"
          description="You approve each request."
          selected={type === "approval"}
          onPress={() => setType("approval")}
        />
      </View>

      <View className="mt-3">
        {saveError ? (
          <View className="mb-3">
            <FormError message={saveError} />
          </View>
        ) : null}
        <Button label="Save changes" onPress={() => void save()} loading={saving} large />
      </View>

      <GroupTitle
        title="Ownership"
        icon={<MaterialCommunityIcons name="crown-outline" size={22} color={PRIMARY} />}
      />
      <View className="overflow-hidden rounded-2xl bg-card">{ownership}</View>
      {withdrawError ? (
        <View className="mt-3">
          <FormError message={withdrawError} />
        </View>
      ) : null}

      <DeleteCommunity communityId={community.id} />
    </View>
  );
}

// A group heading: one small blue icon and an 18 px extrabold title.
function GroupTitle({
  title,
  icon,
  first = false,
}: {
  title: string;
  icon: ReactNode;
  first?: boolean;
}) {
  return (
    <View className={`mb-3 flex-row items-center gap-2 px-1 ${first ? "" : "mt-6"}`}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {icon}
      </View>
      <Text
        accessibilityRole="header"
        className="font-heading-extrabold text-[18px] leading-6 text-ink"
      >
        {title}
      </Text>
    </View>
  );
}

type PendingRowProps = {
  transfer: PendingTransfer;
  withdrawing: boolean;
  onWithdraw: () => void;
};

// The person the request was sent to: 44 px picture, name, "Waiting for an answer" and a tonal
// Withdraw. A deleted account shows as "Someone". Withdraw acts at once, with no dialog (the
// owner can send the request again).
function PendingRow({ transfer, withdrawing, onWithdraw }: PendingRowProps) {
  const name = transfer.person?.displayName ?? "Someone";
  return (
    <View className="min-h-[68px] flex-row items-center gap-3 px-4 py-3">
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Avatar name={name} path={transfer.person?.avatarPath ?? null} size={44} />
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="font-body-medium text-base text-ink">
          {name}
        </Text>
        <Text className="font-body text-sm text-gray-600">Waiting for an answer</Text>
      </View>
      <Button label="Withdraw" variant="tonal" onPress={onWithdraw} loading={withdrawing} />
    </View>
  );
}
