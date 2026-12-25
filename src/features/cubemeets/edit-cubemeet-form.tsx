import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { goBackOr, Screen } from "@/components/ui/screen";
import { useDiscardGuard } from "@/components/ui/use-discard-guard";

import { updateCubemeet, type CubemeetRecord } from "./cubemeets-api";
import { DetailsStep } from "./details-step";
import { useCubemeetForm } from "./use-cubemeet-form";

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
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const page = { pathname: "/cubemeet", params: { id: cubemeet.id } } as const;

  const { leave, dialog } = useDiscardGuard({
    changed: form.hasUnsaved,
    busy: saving,
    message: "Your changes are not saved yet. The Cubemeet stays as it was.",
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
      {dialog}
    </Screen>
  );
}
