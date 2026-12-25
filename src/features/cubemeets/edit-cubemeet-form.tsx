import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { goBackOr, Screen } from "@/components/ui/screen";

import { updateCubemeet, type CubemeetRecord } from "./cubemeets-api";
import { DetailsStep } from "./details-step";
import { useCubemeetForm } from "./use-cubemeet-form";
import { useLeaveGuard } from "./use-leave-guard";

// Changes the details of an Upcoming or Ongoing Cubemeet: one form, Save changes, and back to its
// page. Leaving with changes asks first.
export function EditCubemeetForm({
  cubemeet,
  isCreator,
}: {
  cubemeet: CubemeetRecord;
  // An organizer who is not the creator can change everything except the community.
  isCreator: boolean;
}) {
  const form = useCubemeetForm(cubemeet, []);
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const page = { pathname: "/cubemeet", params: { id: cubemeet.id } } as const;

  const leave = useLeaveGuard(form.hasUnsaved || saving, () => {
    if (!saving) setAsking(true);
  });

  async function save() {
    if (saving || !form.checkName()) return;
    if (!form.hasUnsaved) {
      goBackOr(page);
      return;
    }
    setSaving(true);
    setError(null);
    const { name, description, location, dates, community } = form.values;
    const result = await updateCubemeet({
      id: cubemeet.id,
      name,
      description,
      location,
      dates,
      communityId: community?.id ?? null,
    });
    if (result.ok) {
      leave(() => goBackOr(page));
      return;
    }
    setSaving(false);
    setError(result.message);
  }

  return (
    <Screen
      title="Edit Cubemeet"
      onBack={() => goBackOr(page)}
      footer={
        <View className="gap-2">
          {error ? <FormError message={error} /> : null}
          <Button label="Save changes" large loading={saving} onPress={() => void save()} />
        </View>
      }
    >
      <DetailsStep form={form} canChangeCommunity={isCreator} />
      <ConfirmDialog
        visible={asking}
        title="Discard changes?"
        message="Your changes are not saved yet. The Cubemeet stays as it was."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          leave();
        }}
      />
    </Screen>
  );
}
