import { router } from "expo-router";
import { useState } from "react";
import { Platform, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { goBackOr, Screen } from "@/components/ui/screen";
import { useLeaveGuard } from "@/components/ui/use-leave-guard";

import { CreateStepIndicator } from "./create-step-indicator";
import { saveCubemeet, type CubemeetRecord } from "./cubemeets-api";
import { DetailsStep } from "./details-step";
import { EventsRoundsStep, type EventPlan } from "./events-rounds-step";
import { GenerateScramblesModal } from "./generate-scrambles-modal";
import { ReviewStep } from "./review-step";
import { useCubemeetForm } from "./use-cubemeet-form";

const LAST_STEP = 2;

// Creates a Cubemeet, or finishes a saved draft: Details, Events and rounds, Review. Back goes one
// step back; on the first step it leaves, and asks first when something is not saved. A draft is
// saved from Review or from that question, and keeps its id.
export function CreateCubemeetForm({
  draft,
  draftEvents = [],
}: {
  draft: CubemeetRecord | null;
  draftEvents?: EventPlan[];
}) {
  const form = useCubemeetForm(draft, draftEvents);
  const { values } = form;
  const [step, setStep] = useState(() =>
    draft ? Math.min(Math.max(Math.trunc(draft.draftStep), 0), LAST_STEP) : 0,
  );
  const [busy, setBusy] = useState<"creating" | "saving" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  // Set after Create Cubemeet while the scrambles are being generated.
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);

  function goTo(next: number) {
    setStep(next);
    setError(null);
  }

  const leave = useLeaveGuard(step > 0 || form.hasUnsaved || busy !== null, () => {
    if (busy !== null) return;
    if (step > 0) {
      goTo(step - 1);
      return;
    }
    setError(null);
    setAsking(true);
  });

  // The id of the saved Cubemeet, or null when it failed (`error` then says why).
  async function save(publish: boolean): Promise<string | null> {
    setBusy(publish ? "creating" : "saving");
    setError(null);
    const result = await saveCubemeet({
      id: draft?.id ?? null,
      publish,
      step,
      name: values.name,
      description: values.description,
      location: values.location,
      dates: values.dates,
      communityId: values.community?.id ?? null,
      events: values.events,
    });
    if (result.ok) return result.id;
    setBusy(null);
    setError(result.message);
    return null;
  }

  async function saveDraft() {
    if (busy !== null) return;
    if ((await save(false)) === null) return;
    setAsking(false);
    leave(() => router.dismissTo("/"));
  }

  async function create() {
    if (busy !== null) return;
    if (values.name.trim() === "") {
      setError("Enter a name to continue.");
      return;
    }
    const id = await save(true);
    if (id === null) return;
    // Scrambles are generated on the phone. On the web they are added later.
    if (Platform.OS !== "web" && values.events.length > 0) setGeneratingFor(id);
    else openCreated(id);
  }

  function openCreated(id: string) {
    leave(() => router.replace({ pathname: "/cubemeet", params: { id, created: "1" } }));
  }

  return (
    <Screen
      title={draft ? "Finish draft" : "Create Cubemeet"}
      onBack={() => goBackOr("/")}
      scrollKey={String(step)}
      footer={
        step < LAST_STEP ? (
          <Button
            label="Next"
            large
            onPress={() => {
              if (form.checkName()) goTo(step + 1);
              else setStep(0);
            }}
          />
        ) : (
          <View className="gap-2">
            {error && !asking ? <FormError message={error} /> : null}
            <Button
              label="Create Cubemeet"
              large
              loading={busy === "creating"}
              disabled={busy === "saving"}
              onPress={() => void create()}
            />
            <Button
              label="Save draft"
              variant="tonal"
              large
              loading={busy === "saving"}
              disabled={busy === "creating"}
              onPress={() => void saveDraft()}
            />
          </View>
        )
      }
    >
      <View className="gap-6">
        <CreateStepIndicator current={step} />
        {step === 0 ? <DetailsStep form={form} /> : null}
        {step === 1 ? (
          <EventsRoundsStep events={values.events} onChange={(events) => form.set({ events })} />
        ) : null}
        {step === LAST_STEP ? (
          <ReviewStep
            values={values}
            disabled={busy !== null}
            onEditDetails={() => goTo(0)}
            onEditEvents={() => goTo(1)}
          />
        ) : null}
      </View>

      {generatingFor ? (
        <GenerateScramblesModal
          cubemeetId={generatingFor}
          events={values.events}
          onFinished={() => openCreated(generatingFor)}
        />
      ) : null}

      <ConfirmDialog
        visible={asking}
        tone="primary"
        title="Leave without saving?"
        message="Your Cubemeet is not saved yet. Save it as a draft to finish it later."
        confirmLabel="Save draft"
        cancelLabel="Keep editing"
        phase={busy === "saving" ? "working" : error ? "error" : "ready"}
        errorText={error ?? undefined}
        onCancel={() => {
          setAsking(false);
          setError(null);
        }}
        onConfirm={() => void saveDraft()}
        extra={{
          label: "Leave without saving",
          onPress: () => {
            setAsking(false);
            leave();
          },
        }}
      />
    </Screen>
  );
}
