import { useState } from "react";
import { View } from "react-native";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { goBackOr } from "@/components/ui/go-back";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { RoundButton } from "@/components/ui/round-button";
import { Toolbar } from "@/components/ui/toolbar";
import { useDiscardGuard } from "@/components/ui/use-discard-guard";
import { feel } from "@/lib/feel";

import { updateCubemeet, type CubemeetRecord } from "./cubemeets-api";
import { DetailsStep } from "./details-step";
import { isPrivateWith, useCubemeetForm } from "./use-cubemeet-form";

// Changes the details of a Cubemeet that is not finished: the check saves and goes back. Leaving with
// changes asks first, and so does making a private one public.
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
  const [opening, setOpening] = useState(false);
  const back = () => goBackOr({ pathname: "/cubemeet", params: { id: cubemeet.id } });

  const { leave, dialog } = useDiscardGuard({
    changed: form.hasUnsaved,
    busy: saving,
    message: "Your changes are not saved yet.",
  });

  function check() {
    if (saving || !form.checkName()) return;
    if (!form.hasUnsaved) back();
    else if (cubemeet.isPrivate && !isPrivateWith(form.values)) setOpening(true);
    else void save();
  }

  async function save() {
    setSaving(true);
    setError(null);
    const { name, kind, description, location, dates, community, ownPrivate } = form.values;
    const result = await updateCubemeet({
      id: cubemeet.id,
      name,
      kind,
      description,
      location,
      dates,
      communityId: community?.id ?? null,
      isPrivate: ownPrivate,
    });
    if (result.ok) {
      feel.done();
      leave(back);
      return;
    }
    setSaving(false);
    setError(result.message);
  }

  return (
    <Page
      arrives="afterLoading"
      toolbar={
        <Toolbar
          title="Edit Cubemeet"
          onClose={back}
          right={
            <RoundButton icon="check" kind="main" label="Save" loading={saving} onPress={check} />
          }
        />
      }
    >
      <View className="gap-6">
        {error ? <Note kind="problem" text={error} /> : null}
        <DetailsStep
          form={form}
          canChangeKind={cubemeet.status === "upcoming"}
          canChangeCommunity={isCreator}
        />
      </View>
      {dialog}
      <ConfirmDialog
        visible={opening}
        tone="primary"
        title="Make this public?"
        message="Everyone can then see it."
        confirmLabel="Make public"
        onCancel={() => setOpening(false)}
        onConfirm={() => {
          setOpening(false);
          void save();
        }}
      />
    </Page>
  );
}
